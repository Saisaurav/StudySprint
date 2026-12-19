/* StudySprint — Dashboard page */
(function () {
  'use strict';
  var S = window.Store;
  var chartRange = 'week';
  var $ = function (id) { return document.getElementById(id); };

  // Earthy journal palette: terracotta, olive, mustard, clay, sage, rose, teal-grey, peach
  var SUBJECT_COLORS = ['#B8502F', '#6B7540', '#C9963A', '#7A4B32', '#9AA37A', '#C27A6B', '#5E7B76', '#E2A47E'];
  function colorFor(subject, subjects) {
    var i = subjects.indexOf(subject);
    return SUBJECT_COLORS[(i < 0 ? 0 : i) % SUBJECT_COLORS.length];
  }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function render() {
    var sessions = S.getSessions();
    var today = S.todayISO();
    var goal = S.getGoal();
    var week = S.weekSessions(sessions, today);
    var weekMin = S.sumMinutes(week);
    var pct = Math.min(100, Math.round((weekMin / 60 / goal) * 100));
    var subjects = Object.keys(S.minutesBySubject(sessions)).sort();

    $('todayLabel').textContent = S.formatDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('emptyState').hidden = sessions.length > 0;

    // Stat cards
    $('statWeekHours').textContent = S.fmtHours(weekMin);
    $('statWeekSessions').textContent = week.length + (week.length === 1 ? ' session' : ' sessions') + ' · ' + S.fmtMinutes(weekMin);
    $('statGoalPct').textContent = pct + '%';
    $('statGoalSub').textContent = 'of ' + S.hoursWord(goal) + ' target';

    var weak = S.weakestSubject(sessions);
    $('statWeakest').textContent = weak ? weak.subject : '—';
    $('statWeakestSub').textContent = weak
      ? 'Lowest rating ' + weak.minConfidence + '/5 · ' + weak.count + (weak.count === 1 ? ' session' : ' sessions')
      : 'Lowest recorded confidence';

    var st = S.streak(sessions, today);
    $('statStreak').textContent = st.days + (st.days === 1 ? ' day' : ' days');
    $('statStreakSub').textContent = st.studiedToday ? 'You studied today. Nice.' : 'Log today to keep it going';

    // Goal + progress
    $('goalPill').textContent = S.round1(weekMin / 60) + ' / ' + S.round1(goal) + ' h';
    $('goalBar').style.width = pct + '%';
    $('goalBar').classList.toggle('done', pct >= 100);
    $('goalProgress').setAttribute('aria-valuenow', String(pct));
    var remaining = goal - weekMin / 60;
    $('goalText').textContent = remaining > 0.05
      ? S.hoursWord(remaining) + ' to go this week (about ' + S.fmtMinutes(Math.ceil((remaining * 60) / 7)) + ' a day).'
      : 'Target reached — you studied ' + S.fmtHours(weekMin) + ' this week.';
    if (document.activeElement !== $('goalInput')) $('goalInput').value = goal;

    renderAlerts(S.buildAlerts(sessions, goal, today));
    renderSubjectChart(chartRange === 'week' ? week : sessions, subjects);
    renderDailyChart(S.dailyMinutes(sessions, today), today);
    renderRecent(S.sortNewest(sessions).slice(0, 5), subjects);
    renderExams(S.upcomingExams(today).slice(0, 3));
    renderCoach(S.coachNotes(sessions, goal, today));
  }

  function renderExams(exams) {
    if (!exams.length) {
      $('examList').innerHTML = '<li class="muted small exam-empty">No exams added. <a class="link" href="tools.html#exams">Add your exam dates</a> to get a countdown and reminders.</li>';
      return;
    }
    $('examList').innerHTML = exams.map(function (e) {
      var urgent = e.daysLeft <= 7 ? ' urgent' : '';
      return '<li class="exam-item' + urgent + '">' +
        '<span class="exam-days"><strong>' + e.daysLeft + '</strong><small>' + (e.daysLeft === 1 ? 'day' : 'days') + '</small></span>' +
        '<div class="exam-main"><p class="exam-title">' + S.escapeHTML(e.subject) +
        (e.name ? ' <span class="muted">· ' + S.escapeHTML(e.name) + '</span>' : '') + '</p>' +
        '<p class="exam-meta">' + S.formatDate(e.date, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + S.daysLeftText(e.daysLeft) + '</p></div></li>';
    }).join('');
  }

  function renderCoach(notes) {
    $('coachList').innerHTML = notes.map(function (n) { return '<li>' + S.escapeHTML(n) + '</li>'; }).join('');
  }

  function renderAlerts(alerts) {
    $('alertCount').textContent = alerts.length;
    $('alertsList').innerHTML = alerts.map(function (a) {
      return '<li class="alert alert-' + a.type + '">' +
        '<p class="alert-title">' + S.escapeHTML(a.title) + '</p>' +
        '<p class="alert-text">' + S.escapeHTML(a.text) + '</p></li>';
    }).join('');
  }

  function renderSubjectChart(list, allSubjects) {
    var el = $('subjectChart');
    var bySub = S.minutesBySubject(list);
    // In "This week" view, show subjects studied before but not this week as 0 so gaps are visible
    allSubjects.forEach(function (s) { if (!(s in bySub)) bySub[s] = 0; });
    var rows = Object.keys(bySub).map(function (k) { return { subject: k, minutes: bySub[k] }; })
      .sort(function (a, b) { return b.minutes - a.minutes || a.subject.localeCompare(b.subject); });

    if (!rows.length) {
      el.innerHTML = '<p class="muted chart-empty">No sessions to chart yet.</p>';
      return;
    }
    var max = Math.max.apply(null, rows.map(function (r) { return r.minutes; })) || 1;
    el.innerHTML = rows.map(function (r) {
      var w = r.minutes ? Math.max(2, (r.minutes / max) * 100) : 0;
      return '<div class="bar-row">' +
        '<span class="bar-label" title="' + S.escapeHTML(r.subject) + '">' + S.escapeHTML(r.subject) + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + w + '%;background:' + colorFor(r.subject, allSubjects) + '"></div></div>' +
        '<span class="bar-value">' + (r.minutes ? S.fmtMinutes(r.minutes) : '0m') + '</span>' +
        '</div>';
    }).join('');
  }

  function renderDailyChart(days, today) {
    var max = Math.max.apply(null, days.map(function (d) { return d.minutes; })) || 1;
    $('dailyChart').innerHTML = days.map(function (d) {
      var h = d.minutes ? Math.max(4, (d.minutes / max) * 100) : 0;
      var label = S.formatDate(d.date, { weekday: 'short' });
      return '<div class="col' + (d.date === today ? ' today' : '') + '" title="' + S.formatDate(d.date) + ': ' + d.minutes + ' min">' +
        '<span class="col-value">' + (d.minutes ? d.minutes : '') + '</span>' +
        '<div class="col-track"><div class="col-fill" style="height:' + h + '%"></div></div>' +
        '<span class="col-label">' + label + '</span></div>';
    }).join('');
  }

  function renderRecent(list, subjects) {
    if (!list.length) {
      $('recentList').innerHTML = '<li class="muted small">Nothing logged yet.</li>';
      return;
    }
    $('recentList').innerHTML = list.map(function (s) {
      return '<li class="recent-item">' +
        '<span class="dot" style="background:' + colorFor(s.subject, subjects) + '"></span>' +
        '<div class="recent-main"><p class="recent-title">' + S.escapeHTML(s.subject) +
        (s.topic ? ' <span class="muted">· ' + S.escapeHTML(s.topic) + '</span>' : '') + '</p>' +
        '<p class="recent-meta">' + S.formatDate(s.date) + ' · ' + S.fmtMinutes(s.minutes) + '</p></div>' +
        '<span class="conf conf-' + s.confidence + '" title="Confidence ' + s.confidence + ' of 5">' + s.confidence + '/5</span>' +
        '</li>';
    }).join('');
  }

  /* ---------- Events ---------- */
  $('goalForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var res = S.setGoal($('goalInput').value.trim());
    $('goalError').textContent = res.ok ? '' : res.error;
    $('goalInput').classList.toggle('invalid', !res.ok);
    if (res.ok) { $('goalInput').blur(); toast('Weekly goal saved'); render(); }
  });

  document.querySelectorAll('.seg-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      chartRange = btn.dataset.range;
      document.querySelectorAll('.seg-btn').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      render();
    });
  });

  $('loadSampleBtn').addEventListener('click', function () {
    S.loadSampleData();
    toast('Sample data loaded');
  });

  $('resetBtn').addEventListener('click', function () {
    if (confirm('Delete all study sessions and your goal from this browser? This cannot be undone.')) {
      S.clearAll();
      toast('All data cleared');
    }
  });

  S.onChange(render);
  // Re-render when the tab becomes visible again (e.g. date changed overnight)
  document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });
  render();
})();
