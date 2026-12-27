(function () {
  'use strict';

  var CFG = window.ZOMATO_LITE_CONFIG;
  var $ = function (id) { return document.getElementById(id); };

  var state = {
    restaurants: [],
    query: '',
    sort: 'name',
    activeTab: 'browse',
    dishes: [],
    restaurantId: null,
    summary: null,
    filters: { sort: 'newest', stars: 'all', tag: 'all' },
    offset: 0,
    hasMore: false,
    loadedReviews: [],
    selectedStars: 0,
    selectedTags: new Set(),
    tagCounts: new Map(),
    pendingReportId: null,
    submitting: false,
  };

  // --- helpers -------------------------------------------------------------
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function charLength(str) { return Array.from(str).length; }

  function getInitialRestaurantId() {
    var match = window.location.pathname.match(/\/r\/(\d{1,9})/);
    if (match) return Number(match[1]);
    var query = new URLSearchParams(window.location.search);
    var q = query.get('restaurant') || query.get('id');
    if (q && /^\d{1,9}$/.test(q)) return Number(q);
    return null;
  }

  var memoryDeviceKey = null;
  function getDeviceKey() {
    if (memoryDeviceKey) return memoryDeviceKey;
    try {
      var key = window.localStorage.getItem('zomato_lite_device_key');
      if (!key) {
        key = (window.crypto && window.crypto.randomUUID)
          ? window.crypto.randomUUID()
          : 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
        window.localStorage.setItem('zomato_lite_device_key', key);
      }
      memoryDeviceKey = key;
      return key;
    } catch (e) {
      memoryDeviceKey = 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      return memoryDeviceKey;
    }
  }

  async function api(path, options) {
    var opts = options || {};
    var headers = { 'X-Device-Key': getDeviceKey() };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    var response = await fetch(path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store',
    });
    var data = null;
    try { data = await response.json(); } catch (e) { /* non-JSON error */ }
    if (!response.ok) {
      var err = new Error((data && data.error) || 'Request failed. Please try again.');
      err.status = response.status;
      throw err;
    }
    return data;
  }

  function starsHtml(stars) {
    var out = '';
    for (var i = 1; i <= 5; i += 1) {
      out += i <= stars ? '★' : '<span class="empty-star">★</span>';
    }
    return out;
  }

  function formatDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    var diffDays = Math.floor((Date.now() - d.getTime()) / 86400000);
    var relative = diffDays <= 0 ? 'today' : diffDays === 1 ? 'yesterday' : diffDays < 30 ? diffDays + ' days ago' : '';
    return escapeHtml(day) + (relative ? ' <span class="muted">· ' + relative + '</span>' : '');
  }

  function initials(name) {
    var parts = String(name || '?').trim().split(/\s+/);
    return (parts[0] ? parts[0][0] : '?') + (parts[1] ? parts[1][0] : '');
  }

  var toastTimer = null;
  function toast(message) {
    var el = $('toast');
    el.textContent = message;
    el.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.hidden = true; }, 4200);
  }

  function showError(message) {
    var banner = $('status-banner');
    banner.textContent = message;
    banner.hidden = !message;
  }

  // --- restaurant list -----------------------------------------------------
  function summaryTags(list, sentiment) {
    if (!list || !list.length) return '<span class="tag-placeholder">Not enough mentions yet</span>';
    return list.map(function (t) {
      return '<span class="summary-tag ' + sentiment + '">' + escapeHtml(t.tag)
        + ' <b>' + Number(t.count) + '</b></span>';
    }).join('');
  }

  function visibleRestaurants() {
    var q = state.query.trim().toLowerCase();
    var list = state.restaurants.filter(function (r) {
      return !q || r.name.toLowerCase().indexOf(q) >= 0 || (r.area || '').toLowerCase().indexOf(q) >= 0;
    });
    list.sort(function (a, b) {
      if (state.sort === 'rating') {
        return b.summary.average - a.summary.average || b.summary.count - a.summary.count || a.name.localeCompare(b.name);
      }
      if (state.sort === 'reviews') {
        return b.summary.count - a.summary.count || b.summary.average - a.summary.average || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
    return list;
  }

  function renderRestaurantList() {
    var list = visibleRestaurants();
    $('browse-count').textContent = list.length + (list.length === 1 ? ' restaurant' : ' restaurants')
      + (state.query.trim() ? ' matching "' + state.query.trim() + '"' : '');
    showError('');

    if (!list.length) {
      $('restaurant-list').innerHTML = '<div class="empty-state"><strong>No restaurants found</strong>Try a different name or area.</div>';
      return;
    }

    $('restaurant-list').innerHTML = list.map(function (r) {
      var s = r.summary;
      var selected = r.id === state.restaurantId;
      return '<article class="card restaurant-card' + (selected ? ' is-selected' : '') + '" data-restaurant-id="' + r.id + '" tabindex="0" role="button" aria-pressed="' + selected + '" aria-label="View reviews for ' + escapeHtml(r.name) + '">'
        + '<div class="restaurant-card-head">'
        + '<div>'
        + '<h2>' + escapeHtml(r.name) + (selected ? '<span class="selected-pill">Viewing</span>' : '') + '</h2>'
        + '<p class="area">' + escapeHtml(r.area || '') + '</p>'
        + '</div>'
        + '<div class="browse-score">'
        + '<span class="browse-score-value">' + (s.count ? Number(s.average).toFixed(1) : '–') + '</span>'
        + '<span class="browse-score-stars" aria-label="' + s.average + ' out of 5 stars">' + starsHtml(Math.round(s.average)) + '</span>'
        + '<span class="review-count">' + s.count + (s.count === 1 ? ' review' : ' reviews') + '</span>'
        + '</div>'
        + '</div>'
        + (s.count > 0 && s.count < 5 ? '<p class="low-sample">Only ' + s.count + ' review' + (s.count === 1 ? '' : 's') + ' so far — a small sample, so judge with care.</p>' : '')
        + '<div class="tags-summary browse-tags">'
        + '<div class="tag-column"><h3><span class="dot dot-like" aria-hidden="true"></span>Likes</h3><div class="tag-list">' + summaryTags(s.top_likes, 'like') + '</div></div>'
        + '<div class="tag-column"><h3><span class="dot dot-dislike" aria-hidden="true"></span>Dislikes</h3><div class="tag-list">' + summaryTags(s.top_dislikes, 'dislike') + '</div></div>'
        + '</div>'
        + '<div class="restaurant-card-foot">'
        + '<span>' + (selected ? 'Shown below ↓' : 'View reviews below ↓') + '</span>'
        + '<span class="foot-meta">Tap to select</span>'
        + '</div>'
        + '</article>';
    }).join('');
  }

  async function loadRestaurantList() {
    var data = await api('/api/restaurants');
    state.restaurants = data.restaurants || [];
    renderRestaurantList();
  }

  // --- selected restaurant rendering ---------------------------------------
  function renderSummary(summary) {
    state.summary = summary;
    $('avg-rating').textContent = summary.count ? Number(summary.average).toFixed(1) : '–';
    $('avg-stars').innerHTML = starsHtml(Math.round(summary.average));
    $('review-count-label').textContent = 'Based on ' + summary.count + (summary.count === 1 ? ' review' : ' reviews');

    var low = $('low-sample');
    if (summary.count > 0 && summary.count < 5) {
      low.textContent = 'Only ' + summary.count + (summary.count === 1 ? ' review' : ' reviews') + ' so far — a small sample, so judge with care.';
      low.hidden = false;
    } else {
      low.hidden = true;
    }

    var breakdownHtml = '';
    for (var s = 5; s >= 1; s -= 1) {
      var n = Number(summary.star_breakdown[s] || 0);
      var pct = summary.count ? Math.round((n / summary.count) * 100) : 0;
      breakdownHtml += '<div class="breakdown-row"><span>' + s + ' ★</span>'
        + '<div class="breakdown-bar"><div class="breakdown-fill" style="width:' + pct + '%"></div></div>'
        + '<span class="breakdown-num">' + n + '</span></div>';
    }
    $('star-breakdown').innerHTML = breakdownHtml;

    $('top-likes').innerHTML = summaryTags(summary.top_likes, 'like');
    $('top-dislikes').innerHTML = summaryTags(summary.top_dislikes, 'dislike');
    $('summary-card').hidden = false;
  }

  function renderTagFilters() {
    var counts = new Map();
    state.loadedReviews.forEach(function (r) {
      (r.tags || []).forEach(function (t) {
        counts.set(t.tag, (counts.get(t.tag) || 0) + 1);
      });
    });
    state.tagCounts = counts;
    var tags = Array.from(counts.entries()).sort(function (a, b) {
      return b[1] - a[1] || a[0].localeCompare(b[0]);
    }).slice(0, 8);

    var html = '';
    if (tags.length) {
      html += '<button type="button" class="chip' + (state.filters.tag === 'all' ? ' is-active' : '') + '" data-tag="all">All tags</button>';
      tags.forEach(function (entry) {
        var active = state.filters.tag === entry[0] ? ' is-active' : '';
        html += '<button type="button" class="chip' + active + '" data-tag="' + escapeHtml(entry[0]) + '">'
          + escapeHtml(entry[0]) + '<span class="chip-count">' + entry[1] + '</span></button>';
      });
    }
    $('tag-filters').innerHTML = html;
  }

  function renderReviews() {
    var list = $('review-list');
    if (!state.loadedReviews.length) {
      var isFiltered = state.filters.stars !== 'all' || state.filters.tag !== 'all';
      list.innerHTML = '<div class="empty-state"><strong>'
        + (isFiltered ? 'No reviews match these filters' : 'No reviews yet')
        + '</strong>'
        + (isFiltered ? 'Try clearing a filter to see more reviews.' : 'Be the first to share an honest experience at this restaurant.')
        + (isFiltered ? '<button type="button" class="btn btn-outline" id="clear-filters-btn">Clear filters</button>' : '')
        + '</div>';
      $('load-more-btn').hidden = true;
      $('filtered-count').textContent = '';
      return;
    }

    list.innerHTML = state.loadedReviews.map(function (r) {
      var tagsHtml = (r.tags || []).map(function (t) {
        return '<span class="review-tag ' + escapeHtml(t.sentiment) + '">' + escapeHtml(t.tag) + '</span>';
      }).join('');
      var pending = state.pendingReportId === r.id;
      var reportPanel = pending
        ? '<div class="report-panel" data-report-review="' + r.id + '">'
          + '<p>Why are you reporting this review?</p>'
          + '<div class="report-panel-row">'
          + '<select class="report-reason" aria-label="Report reason">'
          + CFG.REPORT_REASONS.map(function (reason) {
            return '<option value="' + escapeHtml(reason) + '">' + escapeHtml(reason) + '</option>';
          }).join('')
          + '</select>'
          + '<button type="button" class="btn btn-primary report-submit">Submit report</button>'
          + '<button type="button" class="btn btn-ghost report-cancel">Cancel</button>'
          + '</div><span class="report-error" hidden></span></div>'
        : '';

      return '<article class="review-card" data-review-id="' + r.id + '">'
        + '<div class="review-head">'
        + '<div class="reviewer">'
        + '<span class="avatar" aria-hidden="true">' + escapeHtml(initials(r.display_name)) + '</span>'
        + '<div>'
        + '<div class="reviewer-name">' + escapeHtml(r.display_name)
        + (r.has_verified_order ? '<span class="verified-badge">Verified order</span>' : '') + '</div>'
        + '<div class="review-date"><time datetime="' + escapeHtml(r.created_at) + '">' + formatDate(r.created_at) + '</time></div>'
        + '</div></div>'
        + '<div class="review-stars" aria-label="' + r.stars + ' out of 5 stars">' + starsHtml(r.stars) + '</div>'
        + '</div>'
        + '<p class="review-text">' + escapeHtml(r.text) + '</p>'
        + (tagsHtml ? '<div class="review-tags">' + tagsHtml + '</div>' : '')
        + '<div class="review-foot"><button type="button" class="report-btn" data-report-for="' + r.id + '">Report review</button></div>'
        + reportPanel
        + '</article>';
    }).join('');

    $('load-more-btn').hidden = !state.hasMore;
    var isFiltered = state.filters.stars !== 'all' || state.filters.tag !== 'all';
    $('filtered-count').textContent = isFiltered
      ? 'Showing ' + state.loadedReviews.length + ' matching' + (state.summary ? ' of ' + state.summary.count : '')
      : '';
  }

  async function loadReviews(reset) {
    if (reset) {
      state.offset = 0;
      state.loadedReviews = [];
    }
    var params = new URLSearchParams({
      limit: String(CFG.PAGE_SIZE),
      offset: String(state.offset),
      sort: state.filters.sort,
    });
    if (state.filters.stars !== 'all') params.set('stars', state.filters.stars);
    if (state.filters.tag !== 'all') params.set('tag', state.filters.tag);
    var data = await api('/restaurants/' + state.restaurantId + '/reviews?' + params.toString());
    state.loadedReviews = state.loadedReviews.concat(data.reviews || []);
    state.hasMore = !!data.has_more;
    state.offset = data.next_offset == null ? state.loadedReviews.length : data.next_offset;
    renderTagFilters();
    renderReviews();
  }

  async function refreshSummaryAndReviews() {
    var [summary] = await Promise.all([
      api('/restaurants/' + state.restaurantId + '/summary'),
      loadReviews(true),
    ]);
    renderSummary(summary);
  }

  // --- tabs & food options -------------------------------------------------
  function showTab(tab) {
    state.activeTab = tab;
    var browse = tab === 'browse';
    $('tab-browse').classList.toggle('is-active', browse);
    $('tab-browse').setAttribute('aria-selected', String(browse));
    $('tab-restaurant').classList.toggle('is-active', !browse);
    $('tab-restaurant').setAttribute('aria-selected', String(!browse));
    $('panel-browse').hidden = !browse;
    $('panel-restaurant').hidden = browse;
    $('mobile-cta').hidden = browse || !$('form-card').hidden;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderDishes(dishes) {
    state.dishes = dishes || [];
    $('dishes-card').hidden = !state.dishes.length;
    $('dish-list').innerHTML = state.dishes.map(function (d) {
      return '<div class="dish-card">'
        + '<div class="dish-top"><span class="dish-name">' + escapeHtml(d.name) + '</span>'
        + '<span class="dish-price">₹' + Number(d.price) + '</span></div>'
        + '<p class="dish-desc">' + escapeHtml(d.description || '') + '</p>'
        + '<div class="dish-meta">'
        + '<span class="veg-mark' + (d.is_veg ? '' : ' nonveg') + '" title="' + (d.is_veg ? 'Vegetarian' : 'Non-vegetarian') + '" aria-label="' + (d.is_veg ? 'Vegetarian' : 'Non-vegetarian') + '"></span>'
        + '<span class="dish-category">' + escapeHtml(d.category || 'Popular') + '</span>'
        + '</div></div>';
    }).join('');
  }

  // --- selection -----------------------------------------------------------
  async function selectRestaurant(id) {
    state.restaurantId = id;
    state.pendingReportId = null;
    resetForm();
    closeForm();
    renderRestaurantList();
    try {
      var [restaurant, dishData] = await Promise.all([
        api('/restaurants/' + id),
        api('/restaurants/' + id + '/dishes'),
      ]);
      $('restaurant-name').textContent = restaurant.name;
      $('restaurant-area').textContent = restaurant.area || '';
      $('tab-restaurant').textContent = restaurant.name;
      $('tab-restaurant').disabled = false;
      document.title = restaurant.name + ' · Zomato Lite reviews';
      window.history.replaceState({}, '', '/r/' + id);
      renderDishes(dishData.dishes || []);
      state.filters = { sort: 'newest', stars: 'all', tag: 'all' };
      syncFilterUI();
      await refreshSummaryAndReviews();
      $('cta-row').hidden = false;
      $('reviews-section').hidden = false;
      showTab('restaurant');
    } catch (err) {
      showError(err.message);
    }
  }

  // --- review form ---------------------------------------------------------
  function renderTagPickers() {
    function build(sentiment, tags) {
      return tags.map(function (tag) {
        return '<button type="button" class="tag-toggle ' + sentiment + '" data-tag="' + escapeHtml(tag)
          + '" data-sentiment="' + sentiment + '" aria-pressed="false">' + escapeHtml(tag) + '</button>';
      }).join('');
    }
    $('like-tags').innerHTML = build('like', CFG.LIKE_TAGS);
    $('dislike-tags').innerHTML = build('dislike', CFG.DISLIKE_TAGS);
  }

  function showFormError(message) {
    var el = $('form-error');
    el.textContent = message || '';
    el.hidden = !message;
  }

  function openForm() {
    if (state.activeTab !== 'restaurant' || !state.restaurantId) return;
    $('form-card').hidden = false;
    $('mobile-cta').hidden = true;
    $('display-name').focus();
  }

  function closeForm() {
    $('form-card').hidden = true;
    $('mobile-cta').hidden = state.activeTab !== 'restaurant';
  }

  function resetForm() {
    $('review-form').reset();
    state.selectedStars = 0;
    state.selectedTags.clear();
    document.querySelectorAll('#star-picker .star-btn').forEach(function (btn) {
      btn.classList.remove('active');
      btn.setAttribute('aria-checked', 'false');
    });
    document.querySelectorAll('.tag-toggle').forEach(function (btn) {
      btn.setAttribute('aria-pressed', 'false');
    });
    $('rating-label').textContent = 'Tap a star';
    $('char-counter').textContent = '0 / ' + CFG.MAX_TEXT;
    $('char-counter').classList.remove('over');
    showFormError('');
  }

  async function submitReview(event) {
    event.preventDefault();
    if (state.submitting) return;
    showFormError('');

    var name = $('display-name').value.trim();
    var text = $('review-text').value.trim();
    var textLen = charLength(text);
    if (!name) return showFormError('Please enter your display name.');
    if (!state.selectedStars) return showFormError('Please pick a star rating.');
    if (textLen < CFG.MIN_TEXT || textLen > CFG.MAX_TEXT) {
      return showFormError('Your review must be ' + CFG.MIN_TEXT + '–' + CFG.MAX_TEXT + ' characters.');
    }

    var tags = Array.from(state.selectedTags).map(function (key) {
      var idx = key.indexOf(':');
      return { sentiment: key.slice(0, idx), tag: key.slice(idx + 1) };
    });

    state.submitting = true;
    var btn = $('submit-btn');
    btn.disabled = true;
    btn.textContent = 'Posting…';
    try {
      await api('/restaurants/' + state.restaurantId + '/reviews', {
        method: 'POST',
        body: { display_name: name, stars: state.selectedStars, text: text, tags: tags },
      });
      resetForm();
      closeForm();
      state.filters = { sort: 'newest', stars: 'all', tag: 'all' };
      syncFilterUI();
      await Promise.all([refreshSummaryAndReviews(), loadRestaurantList()]);
      toast('Review posted. Thanks for sharing!');
    } catch (err) {
      // Keep everything the reviewer typed so nothing is lost.
      showFormError(err.message);
    } finally {
      state.submitting = false;
      btn.disabled = false;
      btn.textContent = 'Post review';
    }
  }

  // --- filters -------------------------------------------------------------
  function syncFilterUI() {
    $('sort-select').value = state.filters.sort;
    document.querySelectorAll('#star-filters .chip').forEach(function (chip) {
      chip.classList.toggle('is-active', chip.dataset.stars === state.filters.stars);
    });
    renderTagFilters();
  }

  // --- reporting -----------------------------------------------------------
  async function submitReport(panel) {
    var reviewId = Number(panel.dataset.reportReview);
    var reason = panel.querySelector('.report-reason').value;
    var errEl = panel.querySelector('.report-error');
    var submitBtn = panel.querySelector('.report-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    errEl.hidden = true;
    try {
      var result = await api('/reviews/' + reviewId + '/reports', {
        method: 'POST',
        body: { reason: reason },
      });
      state.pendingReportId = null;
      toast(result.hidden
        ? 'Report logged. This review is now hidden pending moderator review.'
        : 'Report submitted for moderation. Thank you.');
      if (result.hidden) {
        await Promise.all([refreshSummaryAndReviews(), loadRestaurantList()]);
      } else {
        renderReviews();
      }
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit report';
    }
  }

  // --- wiring --------------------------------------------------------------
  function bindEvents() {
    $('browse-search').addEventListener('input', function () {
      state.query = $('browse-search').value;
      renderRestaurantList();
    });
    $('browse-sort').addEventListener('change', function () {
      state.sort = $('browse-sort').value;
      renderRestaurantList();
    });

    $('tab-browse').addEventListener('click', function () { showTab('browse'); });
    $('tab-restaurant').addEventListener('click', function () {
      if (state.restaurantId) showTab('restaurant');
    });
    $('back-to-list').addEventListener('click', function () { showTab('browse'); });

    function onSelectCard(e) {
      var card = e.target.closest('.restaurant-card[data-restaurant-id]');
      if (!card) return;
      var id = Number(card.dataset.restaurantId);
      if (id !== state.restaurantId || state.activeTab !== 'restaurant') {
        selectRestaurant(id);
      } else {
        showTab('restaurant');
      }
    }
    $('restaurant-list').addEventListener('click', onSelectCard);
    $('restaurant-list').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        var card = e.target.closest('.restaurant-card[data-restaurant-id]');
        if (card) { e.preventDefault(); onSelectCard(e); }
      }
    });

    $('star-picker').addEventListener('click', function (e) {
      var btn = e.target.closest('.star-btn');
      if (!btn) return;
      state.selectedStars = Number(btn.dataset.value);
      document.querySelectorAll('#star-picker .star-btn').forEach(function (b) {
        var active = Number(b.dataset.value) <= state.selectedStars;
        b.classList.toggle('active', active);
        b.setAttribute('aria-checked', Number(b.dataset.value) === state.selectedStars ? 'true' : 'false');
      });
      var labels = ['', 'Poor', 'Below average', 'Average', 'Good', 'Excellent'];
      $('rating-label').textContent = labels[state.selectedStars];
      showFormError('');
    });

    document.querySelector('.form-card').addEventListener('click', function (e) {
      var btn = e.target.closest('.tag-toggle');
      if (!btn) return;
      var key = btn.dataset.sentiment + ':' + btn.dataset.tag;
      if (state.selectedTags.has(key)) {
        state.selectedTags.delete(key);
        btn.setAttribute('aria-pressed', 'false');
      } else if (state.selectedTags.size < 6) {
        state.selectedTags.add(key);
        btn.setAttribute('aria-pressed', 'true');
      } else {
        showFormError('Choose up to 6 tags.');
      }
    });

    $('review-text').addEventListener('input', function () {
      var len = charLength($('review-text').value);
      $('char-counter').textContent = len + ' / ' + CFG.MAX_TEXT;
      $('char-counter').classList.toggle('over', len > CFG.MAX_TEXT);
    });

    $('review-form').addEventListener('submit', submitReview);
    $('open-form-btn').addEventListener('click', openForm);
    $('mobile-form-btn').addEventListener('click', openForm);
    $('close-form-btn').addEventListener('click', closeForm);
    $('cancel-form-btn').addEventListener('click', closeForm);

    $('sort-select').addEventListener('change', function () {
      state.filters.sort = $('sort-select').value;
      loadReviews(true).catch(function (err) { toast(err.message); });
    });

    $('star-filters').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.filters.stars = chip.dataset.stars;
      syncFilterUI();
      loadReviews(true).catch(function (err) { toast(err.message); });
    });

    $('tag-filters').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.filters.tag = chip.dataset.tag;
      syncFilterUI();
      loadReviews(true).catch(function (err) { toast(err.message); });
    });

    $('load-more-btn').addEventListener('click', function () {
      loadReviews(false).catch(function (err) { toast(err.message); });
    });

    $('review-list').addEventListener('click', function (e) {
      if (e.target.closest('#clear-filters-btn')) {
        state.filters.stars = 'all';
        state.filters.tag = 'all';
        syncFilterUI();
        loadReviews(true).catch(function (err) { toast(err.message); });
        return;
      }
      var reportBtn = e.target.closest('.report-btn');
      if (reportBtn) {
        var id = Number(reportBtn.dataset.reportFor);
        state.pendingReportId = state.pendingReportId === id ? null : id;
        renderReviews();
        return;
      }
      if (e.target.closest('.report-cancel')) {
        state.pendingReportId = null;
        renderReviews();
        return;
      }
      if (e.target.closest('.report-submit')) {
        submitReport(e.target.closest('.report-panel'));
      }
    });

    $('share-btn').addEventListener('click', async function () {
      var url = window.location.href;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          var tmp = document.createElement('textarea');
          tmp.value = url;
          document.body.appendChild(tmp);
          tmp.select();
          document.execCommand('copy');
          document.body.removeChild(tmp);
        }
        toast('Link copied to clipboard');
      } catch (err) {
        toast('Could not copy — use the address bar to share');
      }
    });
  }

  async function init() {
    document.title = 'Zomato Lite · Honest restaurant reviews';
    renderTagPickers();
    bindEvents();
    try {
      await loadRestaurantList();
      $('tab-count').textContent = String(state.restaurants.length);
      var initialId = getInitialRestaurantId();
      if (initialId && state.restaurants.some(function (r) { return r.id === initialId; })) {
        await selectRestaurant(initialId);
      } else {
        showTab('browse');
      }
    } catch (err) {
      showError(err.message);
    }
  }

  init();
})();
