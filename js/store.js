/* StudySprint — shared data layer (used by every page).
   Stores everything in localStorage. No server, no login. */
(function (global) {
  'use strict';

  var SESSIONS_KEY = 'studysprint.sessions.v1';
  var GOAL_KEY = 'studysprint.goalHours.v1';
  var DEFAULT_GOAL = 10;
  var ALERT_INACTIVE_DAYS = 3;

  var DEFAULT_SUBJECTS = ['Maths', 'Science', 'English', 'History', 'Geography', 'Computer Science'];

  /* ---------- Date helpers (all dates are local YYYY-MM-DD strings) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function toISO(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function parseISO(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    var p = str.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1, p[2]);
    // Reject impossible dates such as 2026-02-30
    if (d.getFullYear() !== p[0] || d.getMonth() !== p[1] - 1 || d.getDate() !== p[2]) return null;
    return d;
  }

  function todayISO() { return toISO(new Date()); }

  function addDays(iso, n) {
    var d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return toISO(d);
  }

  // Whole days from a to b (b - a), DST safe
  function daysBetween(aIso, bIso) {
    var a = parseISO(aIso), b = parseISO(bIso);
    var ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    var ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((ub - ua) / 86400000);
  }

  function formatDate(iso, opts) {
    var d = parseISO(iso);
    if (!d) return iso;
    return d.toLocaleDateString(undefined, opts || { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /* ---------- Formatting ---------- */
  function round1(n) { return Math.round(n * 10) / 10; }

  function fmtHours(minutes) {
    var h = round1(minutes / 60);
    return (h % 1 === 0 ? h.toFixed(0) : h.toFixed(1)) + ' h';
  }

  function hoursWord(hours) {
    var h = round1(hours);
    var txt = h % 1 === 0 ? h.toFixed(0) : h.toFixed(1);
    return txt + (h === 1 ? ' hour' : ' hours');
  }

  function fmtMinutes(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    if (h && m) return h + 'h ' + m + 'm';
    if (h) return h + 'h';
    return m + 'm';
  }

  function escapeHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- Storage ---------- */
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }

  function getSessions() {
    var list = readJSON(SESSIONS_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function saveSessions(list) {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(list));
    emitChange();
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function normaliseSession(data) {
    return {
      date: String(data.date || '').trim(),
      subject: String(data.subject || '').trim().replace(/\s+/g, ' '),
      topic: String(data.topic || '').trim().replace(/\s+/g, ' '),
      minutes: Number(data.minutes),
      confidence: Number(data.confidence)
    };
  }

  /* Returns {} when valid, otherwise { field: message } */
  function validateSession(data) {
    var s = normaliseSession(data);
    var errors = {};
    var d = parseISO(s.date);

    if (!s.date) errors.date = 'Please choose a date.';
    else if (!d) errors.date = 'That date does not exist.';
    else if (s.date > todayISO()) errors.date = 'The date cannot be in the future.';
    else if (s.date < '2000-01-01') errors.date = 'Please enter a realistic date.';

    if (!s.subject) errors.subject = 'Please enter a subject.';
    else if (s.subject.length > 40) errors.subject = 'Keep the subject under 40 characters.';

    if (s.topic.length > 80) errors.topic = 'Keep the topic under 80 characters.';

    if (data.minutes === '' || data.minutes == null || isNaN(s.minutes)) errors.minutes = 'Please enter the minutes studied.';
    else if (!Number.isInteger(s.minutes)) errors.minutes = 'Use whole minutes.';
    else if (s.minutes <= 0) errors.minutes = 'Minutes must be a positive number.';
    else if (s.minutes > 1440) errors.minutes = 'A session cannot be longer than 24 hours (1440 minutes).';

    if (!Number.isInteger(s.confidence) || s.confidence < 1 || s.confidence > 5) {
      errors.confidence = 'Choose a confidence rating from 1 to 5.';
    }
    return errors;
  }

  function addSession(data) {
    var errors = validateSession(data);
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    var s = normaliseSession(data);
    s.id = uid();
    s.createdAt = Date.now();
    var list = getSessions();
    list.push(s);
    saveSessions(list);
    return { ok: true, session: s };
  }

  function updateSession(id, data) {
    var errors = validateSession(data);
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    var list = getSessions();
    var idx = list.findIndex(function (x) { return x.id === id; });
    if (idx === -1) return { ok: false, errors: { _: 'Session not found.' } };
    var s = normaliseSession(data);
    s.id = id;
    s.createdAt = list[idx].createdAt;
    s.updatedAt = Date.now();
    list[idx] = s;
    saveSessions(list);
    return { ok: true, session: s };
  }

  function deleteSession(id) {
    var list = getSessions().filter(function (x) { return x.id !== id; });
    saveSessions(list);
  }

  function getSession(id) {
    return getSessions().find(function (x) { return x.id === id; }) || null;
  }

  function clearAll() {
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem(GOAL_KEY);
    localStorage.removeItem(EXAMS_KEY);
    localStorage.removeItem('studysprint.timer.v1');
    emitChange();
  }

  function getGoal() {
    var g = Number(readJSON(GOAL_KEY, DEFAULT_GOAL));
    return g > 0 ? g : DEFAULT_GOAL;
  }

  function validateGoal(value) {
    if (value === '' || value == null) return 'Please enter your weekly goal.';
    var g = Number(value);
    if (isNaN(g)) return 'Enter a number.';
    if (g < 0.1) return 'The goal must be at least 0.1 hours.';
    if (g > 100) return 'Please choose 100 hours or less per week.';
    return '';
  }

  function setGoal(value) {
    var err = validateGoal(value);
    if (err) return { ok: false, error: err };
    localStorage.setItem(GOAL_KEY, JSON.stringify(round1(Number(value))));
    emitChange();
    return { ok: true };
  }

  /* Newest first: by date, then by when it was added */
  function sortNewest(list) {
    return list.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  function getSubjects() {
    var seen = {};
    var out = [];
    DEFAULT_SUBJECTS.concat(getSessions().map(function (s) { return s.subject; })).forEach(function (name) {
      var k = name.toLowerCase();
      if (!seen[k]) { seen[k] = true; out.push(name); }
    });
    return out;
  }

  /* ---------- Analytics ---------- */
  // "This week" = today and the 6 days before it
  function weekRange(today) {
    today = today || todayISO();
    return { start: addDays(today, -6), end: today };
  }

  function inRange(s, start, end) { return s.date >= start && s.date <= end; }

  function sumMinutes(list) {
    return list.reduce(function (t, s) { return t + (Number(s.minutes) || 0); }, 0);
  }

  function weekSessions(sessions, today) {
    var r = weekRange(today);
    return sessions.filter(function (s) { return inRange(s, r.start, r.end); });
  }

  function minutesBySubject(sessions) {
    var map = {};
    sessions.forEach(function (s) { map[s.subject] = (map[s.subject] || 0) + s.minutes; });
    return map;
  }

  function subjectStats(sessions) {
    var map = {};
    sessions.forEach(function (s) {
      var m = map[s.subject] || (map[s.subject] = { subject: s.subject, count: 0, confSum: 0, minConfidence: 6, minutes: 0, lastDate: s.date });
      m.count++;
      m.confSum += s.confidence;
      m.minConfidence = Math.min(m.minConfidence, s.confidence);
      m.minutes += s.minutes;
      if (s.date > m.lastDate) m.lastDate = s.date;
    });
    return Object.keys(map).map(function (k) {
      var m = map[k];
      m.avgConfidence = m.confSum / m.count;
      return m;
    });
  }

  // Weakest = subject containing the lowest individual recorded confidence; ties prefer the older record, then lower average confidence.
  function weakestSubject(sessions) {
    var stats = subjectStats(sessions);
    if (!stats.length) return null;
    stats.sort(function (a, b) {
      if (a.minConfidence !== b.minConfidence) return a.minConfidence - b.minConfidence;
      if (a.lastDate !== b.lastDate) return a.lastDate < b.lastDate ? -1 : 1;
      return a.avgConfidence - b.avgConfidence;
    });
    return stats[0];
  }

  function dailyMinutes(sessions, today) {
    today = today || todayISO();
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var iso = addDays(today, -i);
      days.push({
        date: iso,
        minutes: sumMinutes(sessions.filter(function (s) { return s.date === iso; }))
      });
    }
    return days;
  }

  // Consecutive days with at least one session, ending today (or yesterday if nothing yet today)
  function streak(sessions, today) {
    today = today || todayISO();
    var dates = {};
    sessions.forEach(function (s) { dates[s.date] = true; });
    var cursor = dates[today] ? today : addDays(today, -1);
    var n = 0;
    while (dates[cursor]) { n++; cursor = addDays(cursor, -1); }
    return { days: n, studiedToday: !!dates[today] };
  }

  /* Smart alerts — recalculated from data each time.
     type: 'warn' | 'danger' | 'success' | 'info' */
  function buildAlerts(sessions, goalHours, today) {
    today = today || todayISO();
    var alerts = [];

    if (!sessions.length) {
      alerts.push({ type: 'info', title: 'Start logging', text: 'Add your first study session to get personalised alerts.' });
      return alerts;
    }

    // 1) Inactive subjects (date based)
    subjectStats(sessions)
      .map(function (s) { s.daysSince = daysBetween(s.lastDate, today); return s; })
      .filter(function (s) { return s.daysSince >= ALERT_INACTIVE_DAYS; })
      .sort(function (a, b) { return b.daysSince - a.daysSince; })
      .forEach(function (s) {
        alerts.push({
          type: s.daysSince >= 7 ? 'danger' : 'warn',
          title: 'Revision reminder',
          text: 'You haven\u2019t studied ' + s.subject + ' for ' + s.daysSince + ' days. Time to revise it!'
        });
      });

    // 2) Weekly target
    var weekMin = sumMinutes(weekSessions(sessions, today));
    var remainingH = goalHours - weekMin / 60;
    if (remainingH > 0.05) {
      alerts.push({
        type: 'warn',
        title: 'Weekly target',
        text: 'You\u2019re ' + hoursWord(remainingH) + ' short of this week\u2019s target.'
      });
    } else {
      alerts.push({
        type: 'success',
        title: 'Target reached',
        text: 'You\u2019ve hit your ' + hoursWord(goalHours) + ' target for this week. Great work!'
      });
    }

    // Exam coming up (date based)
    upcomingExams(today).filter(function (e) { return e.daysLeft <= 7; }).forEach(function (e) {
      var label = e.name ? e.subject + ' (' + e.name + ')' : e.subject;
      alerts.push({
        type: e.daysLeft <= 2 ? 'danger' : 'warn',
        title: 'Exam countdown',
        text: 'Your ' + label + ' exam is ' + daysLeftText(e.daysLeft) + '. Fit in a revision session today.'
      });
    });

    // 3) Low confidence
    var weak = weakestSubject(sessions);
    if (weak && weak.minConfidence <= 2) {
      alerts.push({
        type: 'info',
        title: 'Low confidence',
        text: 'Your lowest recorded confidence in ' + weak.subject + ' is ' + weak.minConfidence + '/5. Plan an extra revision session.'
      });
    }

    // 4) Nothing logged today
    if (!sessions.some(function (s) { return s.date === today; })) {
      alerts.push({ type: 'info', title: 'Today', text: 'No study logged today yet. Even 25 minutes keeps your streak alive.' });
    }

    return alerts;
  }


  /* ---------- Exams (bonus: exam countdown) ---------- */
  var EXAMS_KEY = 'studysprint.exams.v1';

  function getExams() {
    var list = readJSON(EXAMS_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function saveExams(list) {
    localStorage.setItem(EXAMS_KEY, JSON.stringify(list));
    emitChange();
  }

  function validateExam(data) {
    var errors = {};
    var subject = String(data.subject || '').trim();
    var name = String(data.name || '').trim();
    var date = String(data.date || '').trim();
    if (!subject) errors.subject = 'Please choose a subject.';
    else if (subject.length > 40) errors.subject = 'Keep the subject under 40 characters.';
    if (name.length > 60) errors.name = 'Keep the exam name under 60 characters.';
    if (!date) errors.date = 'Please choose the exam date.';
    else if (!parseISO(date)) errors.date = 'That date does not exist.';
    else if (date < todayISO()) errors.date = 'The exam date cannot be in the past.';
    else if (daysBetween(todayISO(), date) > 730) errors.date = 'Please choose a date within the next two years.';
    return errors;
  }

  function addExam(data) {
    var errors = validateExam(data);
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    var exam = {
      id: uid(),
      subject: String(data.subject).trim().replace(/\s+/g, ' '),
      name: String(data.name || '').trim().replace(/\s+/g, ' '),
      date: String(data.date).trim(),
      createdAt: Date.now()
    };
    var list = getExams();
    list.push(exam);
    saveExams(list);
    return { ok: true, exam: exam };
  }

  function deleteExam(id) {
    saveExams(getExams().filter(function (e) { return e.id !== id; }));
  }

  // Upcoming exams (today or later), soonest first, with daysLeft
  function upcomingExams(today) {
    today = today || todayISO();
    return getExams()
      .filter(function (e) { return e.date >= today; })
      .map(function (e) { return Object.assign({}, e, { daysLeft: daysBetween(today, e.date) }); })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }

  function daysLeftText(n) {
    if (n === 0) return 'today';
    if (n === 1) return 'tomorrow';
    return 'in ' + n + ' days';
  }

  /* ---------- Coach notes (bonus: study coach) ----------
     Rule-based suggestions built only from the student's own logs. */
  function coachNotes(sessions, goalHours, today) {
    today = today || todayISO();
    var notes = [];
    if (sessions.length < 3) {
      notes.push('Log a few more sessions and I\u2019ll start spotting patterns in how you study.');
      return notes;
    }
    var week = weekSessions(sessions, today);
    var weekMin = sumMinutes(week);

    // 1) Balance between subjects this week
    var by = minutesBySubject(week);
    var subs = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; });
    var allSubs = subjectStats(sessions).map(function (s) { return s.subject; });
    var missing = allSubs.filter(function (s) { return !(s in by); });
    if (subs.length >= 2 && weekMin) {
      var topShare = Math.round((by[subs[0]] / weekMin) * 100);
      if (topShare >= 40) {
        var low = missing[0] || subs[subs.length - 1];
        notes.push(subs[0] + ' took ' + topShare + '% of your study time this week. Swap one ' + subs[0] + ' session for ' + low + ' to balance things out.');
      }
    }

    // 2) Next exam vs time spent on it
    var next = upcomingExams(today)[0];
    if (next && next.daysLeft <= 21) {
      var spent = by[next.subject] || 0;
      notes.push('Your ' + next.subject + ' exam is ' + daysLeftText(next.daysLeft) + '. You put ' + fmtMinutes(spent) +
        ' into ' + next.subject + ' this week \u2014 ' + (spent < 120 ? 'try a 30-minute session every day until then.' : 'keep that pace and focus on past papers.'));
    }

    // 3) Confidence trend for the most-logged subject
    var stats = subjectStats(sessions).sort(function (a, b) { return b.count - a.count; });
    if (stats[0] && stats[0].count >= 3) {
      var subj = stats[0].subject;
      var ordered = sortNewest(sessions.filter(function (s) { return s.subject === subj; })).reverse();
      var half = Math.floor(ordered.length / 2);
      var avg = function (arr) { return arr.reduce(function (t, s) { return t + s.confidence; }, 0) / arr.length; };
      var before = avg(ordered.slice(0, half)), after = avg(ordered.slice(half));
      if (after - before >= 0.5) notes.push('Your confidence in ' + subj + ' is rising (' + before.toFixed(1) + ' \u2192 ' + after.toFixed(1) + '). What you\u2019re doing is working.');
      else if (before - after >= 0.5) notes.push('Your confidence in ' + subj + ' has dropped (' + before.toFixed(1) + ' \u2192 ' + after.toFixed(1) + '). Go back over the last topic before moving on.');
    }

    // 4) Session length
    var avgLen = sumMinutes(sessions) / sessions.length;
    if (avgLen > 90) notes.push('Your sessions average ' + fmtMinutes(Math.round(avgLen)) + '. Shorter blocks with breaks (try the focus timer) usually stick better.');
    else if (avgLen < 20) notes.push('Your sessions average ' + fmtMinutes(Math.round(avgLen)) + '. Try a 25-minute focus block to go a little deeper.');

    // 5) Best day
    if (notes.length < 3) {
      var days = {};
      sessions.forEach(function (s) {
        var d = parseISO(s.date).toLocaleDateString(undefined, { weekday: 'long' });
        days[d] = (days[d] || 0) + s.minutes;
      });
      var best = Object.keys(days).sort(function (a, b) { return days[b] - days[a]; })[0];
      if (best) notes.push(best + ' is your strongest study day. Put your hardest subject there.');
    }
    return notes.slice(0, 3);
  }

  /* ---------- Fictional sample data ---------- */
  function loadSampleData() {
    var t = todayISO();
    var rows = [
      [0, 'Maths', 'Algebra', 45, 3],
      [0, 'English', 'Essay writing', 30, 4],
      [1, 'Maths', 'Quadratic equations', 60, 3],
      [1, 'History', 'World War I', 40, 2],
      [2, 'Computer Science', 'Loops in Python', 50, 4],
      [3, 'Maths', 'Geometry', 35, 2],
      [4, 'Science', 'Chemical reactions', 55, 2],
      [5, 'English', 'Poetry analysis', 25, 3],
      [6, 'Geography', 'Climate zones', 30, 3],
      [8, 'Science', 'Newton\u2019s laws', 45, 3],
      [9, 'History', 'Industrial Revolution', 50, 2],
      [11, 'Geography', 'Rivers', 40, 4]
    ];
    var list = rows.map(function (r, i) {
      return {
        id: uid() + i, date: addDays(t, -r[0]), subject: r[1], topic: r[2],
        minutes: r[3], confidence: r[4], createdAt: Date.now() - i * 1000
      };
    });
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(list));
    if (localStorage.getItem(GOAL_KEY) == null) localStorage.setItem(GOAL_KEY, JSON.stringify(DEFAULT_GOAL));
    if (!getExams().length) {
      localStorage.setItem(EXAMS_KEY, JSON.stringify([
        { id: uid() + 'e1', subject: 'Science', name: 'Unit test', date: addDays(t, 5), createdAt: Date.now() },
        { id: uid() + 'e2', subject: 'Maths', name: 'Mid-term', date: addDays(t, 16), createdAt: Date.now() }
      ]));
    }
    emitChange();
  }

  /* ---------- Change events (same tab + other tabs) ---------- */
  var listeners = [];
  function onChange(fn) { listeners.push(fn); }
  function emitChange() { listeners.forEach(function (fn) { fn(); }); }
  global.addEventListener('storage', function (e) {
    if (e.key === SESSIONS_KEY || e.key === GOAL_KEY || e.key === EXAMS_KEY || e.key === null) emitChange();
  });

  global.Store = {
    DEFAULT_SUBJECTS: DEFAULT_SUBJECTS,
    // dates
    todayISO: todayISO, parseISO: parseISO, addDays: addDays, daysBetween: daysBetween, formatDate: formatDate,
    // format
    fmtHours: fmtHours, fmtMinutes: fmtMinutes, hoursWord: hoursWord, escapeHTML: escapeHTML, round1: round1,
    // data
    getSessions: getSessions, getSession: getSession, addSession: addSession, updateSession: updateSession,
    deleteSession: deleteSession, clearAll: clearAll, validateSession: validateSession,
    getGoal: getGoal, setGoal: setGoal, validateGoal: validateGoal, sortNewest: sortNewest, getSubjects: getSubjects,
    loadSampleData: loadSampleData, onChange: onChange,
    // analytics
    weekRange: weekRange, weekSessions: weekSessions, sumMinutes: sumMinutes, minutesBySubject: minutesBySubject,
    subjectStats: subjectStats, weakestSubject: weakestSubject, dailyMinutes: dailyMinutes, streak: streak,
    buildAlerts: buildAlerts, coachNotes: coachNotes,
    // exams
    getExams: getExams, addExam: addExam, deleteExam: deleteExam, validateExam: validateExam,
    upcomingExams: upcomingExams, daysLeftText: daysLeftText
  };
})(window);
