/* StudySprint — Focus timer and exam countdown (bonus features) */
(function () {
  'use strict';
  var S = window.Store;
  var $ = function (id) { return document.getElementById(id); };
  var NEW_SUBJECT = '__new__';
  var TIMER_KEY = 'studysprint.timer.v1';
  var RING_LEN = 2 * Math.PI * 96;

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function subjectOptions(select, selected, placeholder) {
    var subjects = S.getSubjects();
    if (selected && subjects.indexOf(selected) === -1) subjects.push(selected);
    select.innerHTML = '<option value="">' + placeholder + '</option>' +
      subjects.map(function (s) { return '<option value="' + S.escapeHTML(s) + '">' + S.escapeHTML(s) + '</option>'; }).join('') +
      '<option value="' + NEW_SUBJECT + '">+ Add a new subject…</option>';
    select.value = selected || '';
  }

  function subjectValue(select, custom) {
    return select.value === NEW_SUBJECT ? custom.value.trim() : select.value;
  }

  function wireCustom(select, custom, onChange) {
    select.addEventListener('change', function () {
      custom.hidden = select.value !== NEW_SUBJECT;
      if (!custom.hidden) custom.focus();
      if (onChange) onChange();
    });
    custom.addEventListener('input', function () { if (onChange) onChange(); });
  }

  /* =====================================================
     Focus timer
     State is saved, so a refresh does not lose a running timer.
     ===================================================== */
  var state = loadState();
  var tickHandle = null;

  function defaultState() {
    return { durationMin: 25, remainingMs: 25 * 60000, endsAt: null, subject: '', phase: 'idle' };
  }
  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem(TIMER_KEY));
      if (s && typeof s.durationMin === 'number') return s;
    } catch (e) { /* ignore */ }
    return defaultState();
  }
  function saveState() { localStorage.setItem(TIMER_KEY, JSON.stringify(state)); }

  function remaining() {
    return state.endsAt ? Math.max(0, state.endsAt - Date.now()) : state.remainingMs;
  }

  function fmtClock(ms) {
    var total = Math.ceil(ms / 1000);
    var m = Math.floor(total / 60), s = total % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function chime() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      [523.25, 659.25, 783.99].forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        var t0 = ctx.currentTime + i * 0.22;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + 0.65);
      });
    } catch (e) { /* sound is optional */ }
  }

  function renderTimer() {
    var rem = remaining();
    var total = state.durationMin * 60000;
    var running = !!state.endsAt;
    var phase = state.phase;

    $('timerDisplay').textContent = fmtClock(rem);
    $('dialRing').style.strokeDasharray = RING_LEN;
    $('dialRing').style.strokeDashoffset = RING_LEN * (rem / total);
    $('timerSubjectLabel').textContent = state.subject || 'Choose a subject';

    $('timerStatus').textContent = { idle: 'Ready', running: 'Focusing', paused: 'Paused', done: 'Finished' }[phase];
    $('timerSetup').classList.toggle('locked', phase !== 'idle');
    $('timerSubject').disabled = phase !== 'idle';
    $('timerSubjectCustom').disabled = phase !== 'idle';
    document.querySelectorAll('#presetChips .chip, #customMinutes').forEach(function (el) { el.disabled = phase !== 'idle'; });
    document.querySelectorAll('.chip[data-preset]').forEach(function (c) {
      c.classList.toggle('active', Number(c.dataset.preset) === state.durationMin);
    });

    $('startBtn').hidden = running || phase === 'done';
    $('startBtn').textContent = phase === 'paused' ? 'Resume' : 'Start';
    $('pauseBtn').hidden = !running;
    $('stopBtn').hidden = phase === 'idle' || phase === 'done';
    $('resetTimerBtn').hidden = phase === 'idle';
    $('timerLog').hidden = phase !== 'done';

    document.title = running ? fmtClock(rem) + ' · ' + (state.subject || 'Focus') + ' · StudySprint' : 'Focus & exams · StudySprint';
  }

  function tick() {
    if (state.endsAt && remaining() <= 0) finish(state.durationMin);
    renderTimer();
  }

  function startTicking() {
    clearInterval(tickHandle);
    tickHandle = setInterval(tick, 250);
  }

  function finish(minutes) {
    clearInterval(tickHandle);
    state.endsAt = null;
    state.remainingMs = 0;
    state.phase = 'done';
    state.loggedMinutes = minutes;
    saveState();
    chime();
    openLogForm(minutes);
  }

  function openLogForm(minutes) {
    $('tlMinutes').value = minutes;
    $('tlTopic').value = '';
    document.querySelectorAll('input[name="tlConfidence"]').forEach(function (r) { r.checked = false; });
    ['minutes', 'topic', 'confidence', 'other'].forEach(function (f) { $('tl-err-' + f).textContent = ''; });
    renderTimer();
  }

  function resetTimer() {
    clearInterval(tickHandle);
    var keepSubject = state.subject;
    var keepDur = state.durationMin;
    state = defaultState();
    state.subject = keepSubject;
    state.durationMin = keepDur;
    state.remainingMs = keepDur * 60000;
    saveState();
    renderTimer();
  }

  function setDuration(min) {
    state.durationMin = min;
    state.remainingMs = min * 60000;
    saveState();
    renderTimer();
  }

  // Setup controls
  subjectOptions($('timerSubject'), state.subject, 'Choose a subject');
  wireCustom($('timerSubject'), $('timerSubjectCustom'), function () {
    state.subject = subjectValue($('timerSubject'), $('timerSubjectCustom'));
    $('timerError').textContent = '';
    saveState();
    renderTimer();
  });

  document.querySelectorAll('.chip[data-preset]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      $('customMinutes').value = '';
      $('timerError').textContent = '';
      setDuration(Number(chip.dataset.preset));
    });
  });

  $('customMinutes').addEventListener('input', function () {
    var v = $('customMinutes').value.trim();
    if (!v) return;
    var n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 180) {
      $('timerError').textContent = 'Choose whole minutes from 1 to 180.';
      return;
    }
    $('timerError').textContent = '';
    setDuration(n);
  });

  $('startBtn').addEventListener('click', function () {
    if (state.phase === 'idle') {
      if (!state.subject) {
        $('timerError').textContent = 'Choose what you are studying first.';
        ($('timerSubjectCustom').hidden ? $('timerSubject') : $('timerSubjectCustom')).focus();
        return;
      }
      if ($('timerError').textContent) return;
      state.remainingMs = state.durationMin * 60000;
    }
    state.endsAt = Date.now() + state.remainingMs;
    state.phase = 'running';
    saveState();
    startTicking();
    renderTimer();
  });

  $('pauseBtn').addEventListener('click', function () {
    state.remainingMs = remaining();
    state.endsAt = null;
    state.phase = 'paused';
    saveState();
    clearInterval(tickHandle);
    renderTimer();
  });

  $('stopBtn').addEventListener('click', function () {
    var elapsedMin = Math.round((state.durationMin * 60000 - remaining()) / 60000);
    if (elapsedMin < 1) {
      toast('Less than a minute — nothing to log.');
      resetTimer();
      return;
    }
    finish(elapsedMin);
  });

  $('resetTimerBtn').addEventListener('click', resetTimer);
  $('discardBtn').addEventListener('click', function () { resetTimer(); toast('Session discarded'); });

  $('timerLog').addEventListener('submit', function (e) {
    e.preventDefault();
    var checked = document.querySelector('input[name="tlConfidence"]:checked');
    var res = S.addSession({
      date: S.todayISO(),
      subject: state.subject,
      topic: $('tlTopic').value,
      minutes: $('tlMinutes').value.trim(),
      confidence: checked ? checked.value : ''
    });
    ['minutes', 'topic', 'confidence'].forEach(function (f) {
      $('tl-err-' + f).textContent = res.ok ? '' : (res.errors[f] || '');
    });
    $('tl-err-other').textContent = !res.ok && (res.errors.subject || res.errors.date) ? (res.errors.subject || res.errors.date) : '';
    $('tlRating').classList.toggle('invalid', !res.ok && !!res.errors.confidence);
    if (!res.ok) return;
    toast('Saved: ' + res.session.subject + ', ' + S.fmtMinutes(res.session.minutes));
    resetTimer();
  });

  // Resume a timer that was running before a refresh
  if (state.phase === 'running' && state.endsAt) {
    if (remaining() <= 0) finish(state.durationMin);
    else startTicking();
  } else if (state.phase === 'done') {
    openLogForm(state.loggedMinutes || state.durationMin);
  }
  $('timerSubjectCustom').hidden = true;
  renderTimer();

  /* =====================================================
     Exam countdown
     ===================================================== */
  function fillExamSubjects() {
    var keep = $('examSubject').value;
    subjectOptions($('examSubject'), keep && keep !== NEW_SUBJECT ? keep : '', 'Choose a subject');
    if (keep === NEW_SUBJECT) $('examSubject').value = NEW_SUBJECT;
  }

  function renderExams() {
    var today = S.todayISO();
    var all = S.getExams();
    var upcoming = S.upcomingExams(today);
    var past = all.filter(function (e) { return e.date < today; })
      .sort(function (a, b) { return a.date < b.date ? 1 : -1; });

    $('examCount').textContent = upcoming.length ? upcoming.length + ' upcoming' : '';

    if (!all.length) {
      $('examListFull').innerHTML = '<li class="muted small exam-empty">No exams yet. Add one above to see a countdown here and on your dashboard.</li>';
      return;
    }

    function item(e, isPast) {
      var days = isPast ? '' : '<span class="exam-days"><strong>' + e.daysLeft + '</strong><small>' + (e.daysLeft === 1 ? 'day' : 'days') + '</small></span>';
      return '<li class="exam-item' + (isPast ? ' past' : e.daysLeft <= 7 ? ' urgent' : '') + '">' + days +
        '<div class="exam-main"><p class="exam-title">' + S.escapeHTML(e.subject) +
        (e.name ? ' <span class="muted">· ' + S.escapeHTML(e.name) + '</span>' : '') + '</p>' +
        '<p class="exam-meta">' + S.formatDate(e.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) +
        ' · ' + (isPast ? 'done' : S.daysLeftText(e.daysLeft)) + '</p></div>' +
        '<button type="button" class="icon-btn icon-btn-danger" data-exam-delete="' + S.escapeHTML(e.id) + '" aria-label="Remove ' + S.escapeHTML(e.subject) + ' exam">Remove</button></li>';
    }

    $('examListFull').innerHTML = upcoming.map(function (e) { return item(e, false); }).join('') +
      (past.length ? '<li class="exam-divider">Past exams</li>' + past.map(function (e) { return item(e, true); }).join('') : '');
  }

  $('examDate').min = S.todayISO();
  fillExamSubjects();
  wireCustom($('examSubject'), $('examSubjectCustom'));

  $('examForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var res = S.addExam({
      subject: subjectValue($('examSubject'), $('examSubjectCustom')),
      name: $('examName').value,
      date: $('examDate').value
    });
    ['subject', 'date', 'name'].forEach(function (f) {
      $('ex-err-' + f).textContent = res.ok ? '' : (res.errors[f] || '');
    });
    $('examSubject').classList.toggle('invalid', !res.ok && !!res.errors.subject);
    $('examDate').classList.toggle('invalid', !res.ok && !!res.errors.date);
    if (!res.ok) return;
    $('examForm').reset();
    $('examSubjectCustom').hidden = true;
    fillExamSubjects();
    toast(res.exam.subject + ' exam added — ' + S.daysLeftText(S.daysBetween(S.todayISO(), res.exam.date)));
  });

  $('examListFull').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-exam-delete]');
    if (!btn) return;
    if (confirm('Remove this exam from your countdown?')) {
      S.deleteExam(btn.dataset.examDelete);
      toast('Exam removed');
    }
  });

  S.onChange(function () { renderExams(); });
  window.addEventListener('storage', function (e) { if (e.key === TIMER_KEY) { state = loadState(); renderTimer(); } });
  renderExams();
})();
