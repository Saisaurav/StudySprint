/* StudySprint — Log / edit session page (F1 add, F3 edit) */
(function () {
  'use strict';
  var S = window.Store;
  var $ = function (id) { return document.getElementById(id); };
  var NEW_SUBJECT = '__new__';
  var form = $('sessionForm');
  var editId = new URLSearchParams(location.search).get('id');
  var editing = null;

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function fillSubjects(selected) {
    var subjects = S.getSubjects();
    if (selected && subjects.indexOf(selected) === -1) subjects.push(selected);
    $('subjectSelect').innerHTML =
      '<option value="">Choose a subject</option>' +
      subjects.map(function (s) {
        return '<option value="' + S.escapeHTML(s) + '">' + S.escapeHTML(s) + '</option>';
      }).join('') +
      '<option value="' + NEW_SUBJECT + '">+ Add a new subject…</option>';
    $('subjectSelect').value = selected || '';
  }

  function toggleCustom() {
    var isNew = $('subjectSelect').value === NEW_SUBJECT;
    $('subjectCustom').hidden = !isNew;
    if (isNew) $('subjectCustom').focus();
  }

  function readForm() {
    var checked = form.querySelector('input[name="confidence"]:checked');
    var sel = $('subjectSelect').value;
    return {
      date: $('date').value,
      subject: sel === NEW_SUBJECT ? $('subjectCustom').value : sel,
      topic: $('topic').value,
      minutes: $('minutes').value.trim(),
      confidence: checked ? checked.value : ''
    };
  }

  function showErrors(errors) {
    ['date', 'subject', 'topic', 'minutes', 'confidence'].forEach(function (f) {
      $('err-' + f).textContent = errors[f] || '';
    });
    $('date').classList.toggle('invalid', !!errors.date);
    $('subjectSelect').classList.toggle('invalid', !!errors.subject);
    $('subjectCustom').classList.toggle('invalid', !!errors.subject);
    $('topic').classList.toggle('invalid', !!errors.topic);
    $('minutes').classList.toggle('invalid', !!errors.minutes);
    form.querySelector('.rating').classList.toggle('invalid', !!errors.confidence);

    var first = ['date', 'subject', 'topic', 'minutes', 'confidence'].find(function (f) { return errors[f]; });
    if (first) {
      var el = first === 'subject'
        ? ($('subjectCustom').hidden ? $('subjectSelect') : $('subjectCustom'))
        : first === 'confidence' ? form.querySelector('input[name="confidence"]') : $(first);
      el.focus();
    }
  }

  function resetForm() {
    form.reset();
    $('date').value = S.todayISO();
    fillSubjects('');
    toggleCustom();
    showErrors({});
  }

  function renderWeek() {
    var goal = S.getGoal();
    var min = S.sumMinutes(S.weekSessions(S.getSessions()));
    var pct = Math.min(100, Math.round((min / 60 / goal) * 100));
    $('weekSoFar').textContent = S.fmtHours(min);
    $('weekGoal').textContent = 'of ' + S.hoursWord(goal) + ' target (' + pct + '%)';
    $('weekBar').style.width = pct + '%';
    $('weekBar').classList.toggle('done', pct >= 100);
  }

  /* ---------- Init ---------- */
  $('date').max = S.todayISO();

  if (editId) {
    editing = S.getSession(editId);
    if (!editing) {
      $('notFound').hidden = false;
      form.hidden = true;
    } else {
      document.title = 'Edit session · StudySprint';
      $('modeEyebrow').textContent = 'Editing';
      $('formTitle').textContent = 'Edit study session';
      $('submitBtn').textContent = 'Save changes';
      $('date').value = editing.date;
      fillSubjects(editing.subject);
      $('topic').value = editing.topic || '';
      $('minutes').value = editing.minutes;
      var r = form.querySelector('input[name="confidence"][value="' + editing.confidence + '"]');
      if (r) r.checked = true;
    }
  } else {
    resetForm();
  }

  /* ---------- Events ---------- */
  $('subjectSelect').addEventListener('change', toggleCustom);

  document.querySelectorAll('.chip[data-min]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      $('minutes').value = chip.dataset.min;
      $('err-minutes').textContent = '';
      $('minutes').classList.remove('invalid');
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = readForm();
    var res = editing ? S.updateSession(editing.id, data) : S.addSession(data);
    if (!res.ok) {
      showErrors(res.errors);
      if (res.errors._) toast(res.errors._);
      return;
    }
    if (editing) {
      toast('Changes saved');
      setTimeout(function () { location.href = 'history.html'; }, 600);
    } else {
      var keepDate = data.date;
      resetForm();
      $('date').value = keepDate; // handy when logging several sessions for one day
      toast('Session saved — ' + res.session.subject + ', ' + S.fmtMinutes(res.session.minutes));
    }
  });

  S.onChange(renderWeek);
  renderWeek();
})();
