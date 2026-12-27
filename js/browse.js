(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var state = { restaurants: [], query: '', sort: 'name' };

  function escapeHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function starsHtml(stars) {
    var out = '';
    for (var i = 1; i <= 5; i += 1) {
      out += i <= stars ? '★' : '<span class="empty-star">★</span>';
    }
    return out;
  }

  function renderTags(list, sentiment) {
    if (!list || !list.length) {
      return '<span class="tag-placeholder">Not enough mentions yet</span>';
    }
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

  function render() {
    var list = visibleRestaurants();
    $('browse-count').textContent = list.length + (list.length === 1 ? ' restaurant' : ' restaurants')
      + (state.query ? ' matching "' + state.query.trim() + '"' : '');

    if (!list.length) {
      $('restaurant-list').innerHTML = '<div class="empty-state"><strong>No restaurants found</strong>Try a different name or area.</div>';
      return;
    }

    $('restaurant-list').innerHTML = list.map(function (r) {
      var s = r.summary;
      return '<article class="card restaurant-card">'
        + '<div class="restaurant-card-head">'
        + '<div>'
        + '<h2><a href="/r/' + r.id + '">' + escapeHtml(r.name) + '</a></h2>'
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
        + '<div class="tag-column"><h3><span class="dot dot-like" aria-hidden="true"></span>Likes</h3><div class="tag-list">' + renderTags(s.top_likes, 'like') + '</div></div>'
        + '<div class="tag-column"><h3><span class="dot dot-dislike" aria-hidden="true"></span>Dislikes</h3><div class="tag-list">' + renderTags(s.top_dislikes, 'dislike') + '</div></div>'
        + '</div>'
        + '<div class="restaurant-card-foot"><a class="btn btn-outline" href="/r/' + r.id + '">See reviews &amp; write one →</a></div>'
        + '</article>';
    }).join('');
  }

  async function init() {
    $('browse-search').addEventListener('input', function () {
      state.query = $('browse-search').value;
      render();
    });
    $('browse-sort').addEventListener('change', function () {
      state.sort = $('browse-sort').value;
      render();
    });
    try {
      var res = await fetch('/api/restaurants', { cache: 'no-store' });
      if (!res.ok) throw new Error('Could not load restaurants. Please try again.');
      var data = await res.json();
      state.restaurants = data.restaurants || [];
      render();
    } catch (err) {
      var banner = $('status-banner');
      banner.textContent = err.message;
      banner.hidden = false;
    }
  }

  init();
})();
