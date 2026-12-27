(function () {
  'use strict';

  var CFG = window.ZOMATO_LITE_CONFIG;
  var $ = function (id) { return document.getElementById(id); };
  var FALLBACK_IMG = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"%3E%3Crect width="400" height="240" fill="%23f0e4dc"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-size="44" fill="%23d8bdb0"%3EZL%3C/text%3E%3C/svg%3E';

  var state = {
    restaurants: [],
    areaFilter: 'all',
    sortBy: 'rating',
    ratedOnly: false,
    restaurant: null,
    restaurantId: null,
    dishes: [],
    screen: 'home',
    subTab: 'menu',
    summary: null,
    filters: { sort: 'newest', stars: 'all', tag: 'all' },
    offset: 0,
    hasMore: false,
    loadedReviews: [],
    tagCounts: new Map(),
    selectedStars: 0,
    selectedTags: new Set(),
    pendingReportId: null,
    submitting: false,
  };

  // --- helpers -------------------------------------------------------------
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function charLength(str) { return Array.from(str).length; }

  function applyImageFallbacks(root) {
    (root || document).querySelectorAll('img[data-fallback]').forEach(function (img) {
      img.addEventListener('error', function () {
        if (img.src !== FALLBACK_IMG) img.src = FALLBACK_IMG;
      }, { once: true });
    });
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
    return escapeHtml(day) + (relative ? ' · ' + relative : '');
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

  // --- screens & tabs ------------------------------------------------------
  function showScreen(screen, updateUrl) {
    state.screen = screen;
    var home = screen === 'home';
    $('screen-home').hidden = !home;
    $('screen-restaurant').hidden = home;
    if (home) {
      $('mobile-cta').hidden = true;
      if (updateUrl !== false) window.history.pushState({}, '', '/');
      document.title = 'Zomato Lite · Bengaluru restaurants';
    } else if (updateUrl !== false && state.restaurantId) {
      window.history.pushState({}, '', '/r/' + state.restaurantId);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function showSubTab(tab) {
    state.subTab = tab;
    var menu = tab === 'menu';
    $('tab-menu').classList.toggle('is-active', menu);
    $('tab-menu').setAttribute('aria-selected', String(menu));
    $('tab-reviews').classList.toggle('is-active', !menu);
    $('tab-reviews').setAttribute('aria-selected', String(!menu));
    $('panel-menu').hidden = !menu;
    $('panel-reviews').hidden = menu;
    $('mobile-cta').hidden = menu || !$('form-card').hidden;
  }

  // --- SCREEN 1: home ------------------------------------------------------
  function localityOf(area) {
    var parts = String(area || '').split(',').map(function (p) { return p.trim(); });
    return parts.length > 1 ? parts[parts.length - 1] : parts[0];
  }

  function renderAreaOptions() {
    var areas = [];
    state.restaurants.forEach(function (r) {
      var loc = localityOf(r.area);
      if (loc && areas.indexOf(loc) < 0) areas.push(loc);
    });
    areas.sort();
    $('area-filter').innerHTML = '<option value="all">All areas</option>'
      + areas.map(function (a) {
        return '<option value="' + escapeHtml(a) + '">' + escapeHtml(a) + '</option>';
      }).join('');
    $('area-filter').value = state.areaFilter;
  }

  function renderHomeList() {
    var list = state.restaurants.filter(function (r) {
      var s = r.summary;
      if (state.areaFilter !== 'all' && localityOf(r.area) !== state.areaFilter) return false;
      if (state.ratedOnly && !(s.count && s.average >= 4)) return false;
      return true;
    });
    list.sort(function (a, b) {
      if (state.sortBy === 'reviews') {
        return b.summary.count - a.summary.count || b.summary.average - a.summary.average || a.name.localeCompare(b.name);
      }
      if (state.sortBy === 'name') return a.name.localeCompare(b.name);
      return b.summary.average - a.summary.average || b.summary.count - a.summary.count || a.name.localeCompare(b.name);
    });

    $('places-title').textContent = list.length + (list.length === 1 ? ' place to eat' : ' places to eat');
    $('sort-filter').value = state.sortBy;
    $('rated-toggle').setAttribute('aria-pressed', String(state.ratedOnly));

    $('home-list').innerHTML = list.length
      ? list.map(function (r) {
        var s = r.summary;
        var hasRating = s.count > 0;
        var ratingHtml = hasRating
          ? '<span class="rating-badge"><span class="star">★</span>' + Number(s.average).toFixed(1) + '</span>'
          : '<span class="rating-badge new">New</span>';
        var snippet = r.latest_review
          ? '“' + escapeHtml(r.latest_review) + '”'
          : 'Be the first to review it';
        return '<button type="button" class="restaurant-card" data-restaurant-id="' + r.id + '" aria-label="Open ' + escapeHtml(r.name) + '">'
          + '<div class="card-photo-wrap">'
          + '<img class="card-photo" data-fallback src="' + escapeHtml(r.image_url || '') + '" alt="' + escapeHtml(r.name) + '" loading="lazy" />'
          + '</div>'
          + '<div class="card-body">'
          + '<div class="card-title-row"><span class="card-title">' + escapeHtml(r.name) + '</span>' + ratingHtml + '</div>'
          + '<div class="card-sub-row"><span>' + escapeHtml(r.cuisine || '') + '</span>'
          + '<span>' + Number(r.delivery_minutes || 30) + ' min</span></div>'
          + '<p class="card-snippet' + (r.latest_review ? '' : ' empty') + '">' + snippet + '</p>'
          + '</div></button>';
      }).join('')
      : '<div class="empty-state"><strong>No places match these filters</strong>Try clearing a filter.</div>';

    applyImageFallbacks($('home-list'));
  }

  // --- SCREEN 2: hero & menu -----------------------------------------------
  function renderHero(r) {
    var img = $('hero-image');
    img.setAttribute('data-fallback', '');
    img.src = r.image_url || FALLBACK_IMG;
    img.alt = r.name;
    img.onerror = function () { if (img.src !== FALLBACK_IMG) img.src = FALLBACK_IMG; };
    var s = state.summary || { average: 0, count: 0 };
    $('hero-rating').innerHTML = '<span class="star">★</span> ' + (s.count ? Number(s.average).toFixed(1) : 'New');
    $('hero-name').textContent = r.name;
    $('hero-meta').textContent = (r.cuisine ? r.cuisine + ' · ' : '') + (r.area || '') + ' · ' + Number(r.delivery_minutes || 30) + ' min';
    document.title = r.name + ' · Zomato Lite';
  }

  function renderMenu(dishes) {
    state.dishes = dishes || [];
    $('menu-count').textContent = state.dishes.length + (state.dishes.length === 1 ? ' item' : ' items');
    $('menu-list').innerHTML = state.dishes.length
      ? state.dishes.map(function (d) {
        return '<article class="menu-item">'
          + '<img class="menu-thumb" data-fallback src="' + escapeHtml(d.image_url || '') + '" alt="' + escapeHtml(d.name) + '" loading="lazy" />'
          + '<div class="menu-info">'
          + '<div class="menu-name-row"><span class="menu-name">' + escapeHtml(d.name) + '</span>'
          + '<span class="menu-price">₹' + Number(d.price) + '</span></div>'
          + '<p class="menu-desc">' + escapeHtml(d.description || '') + '</p>'
          + '<div class="menu-meta">'
          + '<span class="veg-mark' + (d.is_veg ? '' : ' nonveg') + '" title="' + (d.is_veg ? 'Vegetarian' : 'Non-vegetarian') + '" aria-label="' + (d.is_veg ? 'Vegetarian' : 'Non-vegetarian') + '"></span>'
          + '<span class="dish-category">' + escapeHtml(d.category || 'Popular') + '</span>'
          + '</div></div></article>';
      }).join('')
      : '<div class="empty-state"><strong>No menu items yet</strong>Check back soon.</div>';
    applyImageFallbacks($('menu-list'));
  }

  // --- Reviews tab ---------------------------------------------------------
  function summaryTags(list, sentiment) {
    if (!list || !list.length) return '';
    return list.map(function (t) {
      return '<span class="summary-tag ' + sentiment + '">' + escapeHtml(t.tag)
        + ' <b>' + Number(t.count) + '</b></span>';
    }).join('');
  }

  function renderSummary(summary) {
    state.summary = summary;
    $('avg-rating').textContent = summary.count ? Number(summary.average).toFixed(1) : '–';
    $('avg-stars').innerHTML = starsHtml(Math.round(summary.average));
    $('review-count-label').textContent = 'Based on ' + summary.count + (summary.count === 1 ? ' review' : ' reviews');
    $('top-likes').innerHTML = summaryTags(summary.top_likes, 'like') || '<span class="field-hint">No common likes yet</span>';
    $('top-dislikes').innerHTML = summaryTags(summary.top_dislikes, 'dislike') || '<span class="field-hint">No common dislikes yet</span>';
    $('reviews-summary').hidden = false;
    if (state.restaurant) renderHero(state.restaurant);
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
        + '<div class="reviewer-name">' + escapeHtml(r.display_name) + '</div>'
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
    if (reset) { state.offset = 0; state.loadedReviews = []; }
    var params = new URLSearchParams({
      limit: '10',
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

  // --- opening a restaurant ------------------------------------------------
  async function openRestaurant(id, updateUrl) {
    showError('');
    state.restaurantId = id;
    state.pendingReportId = null;
    resetForm();
    closeForm();
    try {
      var [restaurant, dishData, summary] = await Promise.all([
        api('/restaurants/' + id),
        api('/restaurants/' + id + '/dishes'),
        api('/restaurants/' + id + '/summary'),
      ]);
      state.restaurant = restaurant;
      renderHero(restaurant);
      renderMenu(dishData.dishes || []);
      renderSummary(summary);
      state.filters = { sort: 'newest', stars: 'all', tag: 'all' };
      syncFilterUI();
      await loadReviews(true);
      $('cta-row').hidden = false;
      showSubTab('menu'); // Menu open by default
      showScreen('restaurant', updateUrl);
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
    if (state.screen !== 'restaurant' || state.subTab !== 'reviews' || !state.restaurantId) return;
    $('form-card').hidden = false;
    $('mobile-cta').hidden = true;
    $('display-name').focus();
  }

  function closeForm() {
    $('form-card').hidden = true;
    $('mobile-cta').hidden = state.screen !== 'restaurant' || state.subTab !== 'reviews';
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
      await Promise.all([refreshSummaryAndReviews(), loadHome()]);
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
      if (result.hidden) await refreshSummaryAndReviews();
      else renderReviews();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit report';
    }
  }

  // --- wiring --------------------------------------------------------------
  function bindEvents() {
    $('area-filter').addEventListener('change', function () {
      state.areaFilter = $('area-filter').value;
      renderHomeList();
    });
    $('sort-filter').addEventListener('change', function () {
      state.sortBy = $('sort-filter').value;
      renderHomeList();
    });
    $('rated-toggle').addEventListener('click', function () {
      state.ratedOnly = !state.ratedOnly;
      renderHomeList();
    });

    $('home-list').addEventListener('click', function (e) {
      var card = e.target.closest('.restaurant-card[data-restaurant-id]');
      if (card) openRestaurant(Number(card.dataset.restaurantId), true);
    });

    $('back-btn').addEventListener('click', function () { showScreen('home', true); });
    $('tab-menu').addEventListener('click', function () { showSubTab('menu'); });
    $('tab-reviews').addEventListener('click', function () { showSubTab('reviews'); });

    window.addEventListener('popstate', function () {
      var match = window.location.pathname.match(/\/r\/(\d{1,9})/);
      if (match) {
        var id = Number(match[1]);
        if (id === state.restaurantId && state.restaurant) showScreen('restaurant', false);
        else openRestaurant(id, false);
      } else {
        showScreen('home', false);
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
  }

  async function loadHome() {
    var data = await api('/api/restaurants');
    state.restaurants = data.restaurants || [];
    renderAreaOptions();
    renderHomeList();
  }

  async function init() {
    document.title = 'Zomato Lite · Bengaluru restaurants';
    renderTagPickers();
    bindEvents();
    try {
      await loadHome();
      var match = window.location.pathname.match(/\/r\/(\d{1,9})/);
      var initialId = match ? Number(match[1]) : null;
      var query = new URLSearchParams(window.location.search).get('restaurant');
      if (!initialId && query && /^\d{1,9}$/.test(query)) initialId = Number(query);
      if (initialId && state.restaurants.some(function (r) { return r.id === initialId; })) {
        await openRestaurant(initialId, false);
      } else {
        showScreen('home', false);
      }
    } catch (err) {
      showError(err.message);
    }
  }

  init();
})();
