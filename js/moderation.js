(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  function escapeHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function token() { return $('mod-token').value.trim(); }

  function showError(msg) {
    $('mod-error').textContent = msg || '';
    $('mod-error').hidden = !msg;
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3500);
  }

  async function callApi(method, body) {
    var res = await fetch('/api/moderation', {
      method: method,
      headers: { 'X-Moderator-Token': token(), 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  async function loadQueue() {
    showError('');
    try {
      var data = await callApi('GET');
      $('hidden-section').hidden = false;
      $('reports-section').hidden = false;
      $('hidden-list').innerHTML = data.hidden.length
        ? data.hidden.map(function (r) {
          return '<article class="review-card">'
            + '<div class="review-head"><div><div class="reviewer-name">' + escapeHtml(r.display_name)
            + ' <span class="review-tag dislike">hidden</span></div>'
            + '<div class="review-date">Review #' + r.id + ' · ' + r.report_count + ' distinct reports</div></div>'
            + '<div class="review-stars">' + '★'.repeat(r.stars) + '</div></div>'
            + '<p class="review-text">' + escapeHtml(r.text) + '</p>'
            + '<div class="review-foot"><button type="button" class="btn btn-outline" data-status="visible" data-id="' + r.id + '">Restore review</button></div>'
            + '</article>';
        }).join('')
        : '<p class="field-hint">No hidden reviews.</p>';

      $('reports-list').innerHTML = data.reports.length
        ? data.reports.map(function (row) {
          return '<article class="review-card">'
            + '<div class="reviewer-name">' + escapeHtml(row.reason) + '</div>'
            + '<div class="review-date">Review #' + row.review_id + ' (' + escapeHtml(row.display_name)
            + ') · ' + row.report_count + ' report(s) · status: ' + escapeHtml(row.status) + '</div>'
            + '<p class="review-text">' + escapeHtml(row.text) + '</p>'
            + '<div class="review-foot">'
            + '<button type="button" class="btn btn-outline" data-status="hidden" data-id="' + row.review_id + '">Hide review</button>'
            + ' <button type="button" class="btn btn-ghost" data-status="visible" data-id="' + row.review_id + '">Restore</button>'
            + '</div></article>';
        }).join('')
        : '<p class="field-hint">No reports yet.</p>';
    } catch (err) {
      showError(err.message);
    }
  }

  $('load-queue').addEventListener('click', loadQueue);
  $('mod-token').addEventListener('keydown', function (e) { if (e.key === 'Enter') loadQueue(); });

  document.addEventListener('click', async function (e) {
    var btn = e.target.closest('button[data-status]');
    if (!btn) return;
    btn.disabled = true;
    try {
      await callApi('POST', { review_id: Number(btn.dataset.id), status: btn.dataset.status });
      toast('Review updated');
      await loadQueue();
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
    }
  });
})();
