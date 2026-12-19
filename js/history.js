/* StudySprint — History page (F2 saved history, F3 edit/delete, F4 filter/search) */
(function () {
  'use strict';
  var S = window.Store;
  var $ = function (id) { return document.getElementById(id); };
  var pendingDelete = null;

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function fillSubjectFilter() {
    var current = $('fSubject').value;
    var used = {};
    S.getSessions().forEach(function (s) { used[s.subject] = true; });
    var subjects = Object.keys(used).sort(function (a, b) { return a.localeCompare(b); });
    $('fSubject').innerHTML = '<option value="">All subjects</option>' + subjects.map(function (s) {
      return '<option value="' + S.escapeHTML(s) + '">' + S.escapeHTML(s) + '</option>';
    }).join('');
    $('fSubject').value = subjects.indexOf(current) > -1 ? current : '';
  }

  function getFilters() {
    return {
      q: $('q').value.trim().toLowerCase(),
      subject: $('fSubject').value,
      from: $('fFrom').value,
      to: $('fTo').value
    };
  }

  function hasFilters(f) { return !!(f.q || f.subject || f.from || f.to); }

  function applyFilters(list, f) {
    return list.filter(function (s) {
      if (f.subject && s.subject !== f.subject) return false;
      if (f.from && s.date < f.from) return false;
      if (f.to && s.date > f.to) return false;
      if (f.q) {
        var hay = (s.subject + ' ' + (s.topic || '')).toLowerCase();
        if (hay.indexOf(f.q) === -1) return false;
      }
      return true;
    });
  }

  function render() {
    var all = S.getSessions();
    var f = getFilters();

    // Validate date range
    var rangeError = f.from && f.to && f.from > f.to ? '"From" date must be on or before the "To" date.' : '';
    $('filterError').textContent = rangeError;
    $('fFrom').classList.toggle('invalid', !!rangeError);
    $('fTo').classList.toggle('invalid', !!rangeError);

    var list = rangeError ? [] : S.sortNewest(applyFilters(all, f));
    var total = S.sumMinutes(list);

    $('resultSummary').innerHTML = all.length
      ? 'Showing <strong>' + list.length + '</strong> of ' + all.length + ' sessions · <strong>' + S.fmtMinutes(total) + '</strong> studied'
      : '';

    // Highlight active quick range
    var today = S.todayISO();
    document.querySelectorAll('.chip[data-range]').forEach(function (c) {
      var r = c.dataset.range;
      var on = r === 'all' ? (!f.from && !f.to)
        : (f.to === today && f.from === S.addDays(today, -(Number(r) - 1)));
      c.classList.toggle('active', on);
    });

    var empty = list.length === 0;
    $('emptyList').hidden = !empty;
    document.querySelector('.list-header').hidden = empty;
    if (empty) {
      if (!all.length) {
        $('emptyText').textContent = 'No sessions yet. Your saved study sessions will appear here.';
        $('emptyAction').hidden = false;
      } else {
        $('emptyText').textContent = rangeError ? 'Fix the date range to see results.' : 'No sessions match these filters.';
        $('emptyAction').hidden = true;
      }
    }

    $('sessionList').innerHTML = list.map(function (s) {
      var subject = S.escapeHTML(s.subject);
      return '<li class="session-row" data-id="' + S.escapeHTML(s.id) + '">' +
        '<span class="cell-date">' + S.formatDate(s.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + '</span>' +
        '<span class="cell-subject"><strong>' + subject + '</strong>' +
          (s.topic ? '<span class="muted"> · ' + S.escapeHTML(s.topic) + '</span>' : '') + '</span>' +
        '<span class="cell-time">' + S.fmtMinutes(s.minutes) + '</span>' +
        '<span class="cell-conf"><span class="conf conf-' + s.confidence + '">' + s.confidence + '/5</span></span>' +
        '<span class="cell-actions">' +
          '<a class="icon-btn" href="log.html?id=' + encodeURIComponent(s.id) + '" aria-label="Edit ' + subject + ' session">Edit</a>' +
          '<button type="button" class="icon-btn icon-btn-danger" data-delete="' + S.escapeHTML(s.id) + '" aria-label="Delete ' + subject + ' session">Delete</button>' +
        '</span></li>';
    }).join('');
  }

  /* ---------- Delete ---------- */
  var dialog = $('deleteDialog');

  $('sessionList').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-delete]');
    if (!btn) return;
    var s = S.getSession(btn.dataset.delete);
    if (!s) return;
    pendingDelete = s;
    $('delText').textContent = s.subject + (s.topic ? ' · ' + s.topic : '') + ' — ' +
      S.formatDate(s.date) + ', ' + S.fmtMinutes(s.minutes) + '. This cannot be undone.';
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else if (confirm('Delete this session? ' + $('delText').textContent)) {
      doDelete();
    }
  });

  function doDelete() {
    if (!pendingDelete) return;
    S.deleteSession(pendingDelete.id);
    toast('Session deleted');
    pendingDelete = null;
  }

  dialog.addEventListener('close', function () {
    if (dialog.returnValue === 'confirm') doDelete();
    else pendingDelete = null;
  });

  /* ---------- Filters ---------- */
  ['q', 'fSubject', 'fFrom', 'fTo'].forEach(function (id) {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', render);
  });

  document.querySelectorAll('.chip[data-range]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var r = chip.dataset.range;
      var today = S.todayISO();
      $('fFrom').value = r === 'all' ? '' : S.addDays(today, -(Number(r) - 1));
      $('fTo').value = r === 'all' ? '' : today;
      render();
    });
  });

  $('filters').addEventListener('reset', function () { setTimeout(render, 0); });
  $('filters').addEventListener('submit', function (e) { e.preventDefault(); });

  // Open with ?subject=Maths to pre-filter (used by dashboard links if needed)
  var params = new URLSearchParams(location.search);

  S.onChange(function () { fillSubjectFilter(); render(); });
  fillSubjectFilter();
  if (params.get('subject')) $('fSubject').value = params.get('subject');
  $('fTo').max = S.todayISO();
  $('fFrom').max = S.todayISO();
  render();
})();
