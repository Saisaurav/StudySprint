/* StudySprint — homepage interactions.
   Desk scene toys, scroll reveals, feature tabs, goal picker and the
   page-turn transition into the app. Reads data through js/store.js. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasStore = typeof window.Store !== 'undefined';

  /* ---------- Page-turn transition into the app ---------- */
  var pageTurn = $('pageTurn');
  function enter(url) {
    if (reduce) { location.href = url; return; }
    pageTurn.classList.add('is-on');
    setTimeout(function () { location.href = url; }, 620);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-enter]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== '_self') return;
    e.preventDefault();
    enter(a.getAttribute('href'));
  });
  // Coming back with the browser's Back button: lift the sheet again
  window.addEventListener('pageshow', function () { pageTurn.classList.remove('is-on'); });

  /* ---------- Returning student? ---------- */
  var weekHoursText = null;
  if (hasStore) {
    try {
      var sessions = Store.getSessions();
      if (sessions.length) {
        var today = Store.todayISO();
        var weekMin = Store.sumMinutes(Store.weekSessions(sessions, today));
        var st = Store.streak(sessions, today);
        var goal = Store.getGoal();
        var pct = Math.min(100, Math.round(weekMin / 60 / goal * 100));
        weekHoursText = Store.fmtHours(weekMin);

        var bits = [weekHoursText + ' this week (' + pct + '% of your ' + Store.hoursWord(goal) + ' goal)'];
        if (st.days > 1) bits.push('a ' + st.days + '-day streak');
        else if (!st.studiedToday) bits.push('nothing logged yet today');
        $('welcomeText').textContent = 'You have ' + bits.join(' and ') + '.';
        $('welcomeNote').hidden = false;
        $('heroCta').textContent = 'Continue to my dashboard';
        $('heroEyebrow').textContent = 'Good to see you again';
        $('sampleBtn').hidden = true;
        var label = document.querySelector('.book-open .scene-hand');
        if (label) label.textContent = weekHoursText + '!';
      }
    } catch (err) { /* storage blocked: show the default homepage */ }
  }

  $('sampleBtn').addEventListener('click', function () {
    if (hasStore) Store.loadSampleData();
    enter('dashboard.html');
  });

  /* ---------- Desk scene toys ---------- */
  var scene = $('deskScene');
  var caption = $('sceneCaption');
  var captionTimer;
  function say(text) {
    clearTimeout(captionTimer);
    caption.classList.add('swap');
    captionTimer = setTimeout(function () { caption.textContent = text; caption.classList.remove('swap'); }, 180);
  }
  function asButton(el, fn) {
    el.addEventListener('click', fn);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); }
    });
  }

  // Touch screens don't get the desktop hint, so the caption carries it
  if (!(window.matchMedia && window.matchMedia('(pointer: fine)').matches)) {
    caption.textContent = 'Tap the lamp, notebook or sticky note!';
  }

  var lamp = $('lamp');
  asButton(lamp, function () {
    var off = scene.classList.toggle('lamp-off');
    lamp.setAttribute('aria-pressed', String(!off));
    say(off ? 'Lights out. Even breaks count.' : 'Lamp\u2019s on. Let\u2019s study.');
  });

  var book = $('notebook');
  asButton(book, function () {
    var open = book.classList.toggle('is-open');
    book.setAttribute('aria-pressed', String(open));
    book.setAttribute('aria-label', open ? 'Notebook, open. Press to close it.' : 'Notebook. Press to open it.');
    say(open
      ? (weekHoursText ? 'Your week so far: ' + weekHoursText + '.' : 'Every session becomes a little bar.')
      : 'Closed for now.');
  });

  var sticky = $('sticky');
  var ticks = 0;
  var stickyLines = ['Maths: ticked off!', 'English too. Nice.', 'Whole list done. Treat yourself.', 'Fresh list, fresh start.'];
  asButton(sticky, function () {
    sticky.classList.remove('t-' + ticks);
    ticks = (ticks + 1) % 4;
    if (ticks) sticky.classList.add('t-' + ticks);
    say(stickyLines[(ticks + 3) % 4]);
  });

  var pencil = $('pencil');
  pencil.addEventListener('click', function () {
    pencil.classList.remove('wiggle');
    void pencil.getBBox();          // restart the animation
    pencil.classList.add('wiggle');
    say('Sharpened and ready.');
  });
  pencil.addEventListener('animationend', function () { pencil.classList.remove('wiggle'); });

  $('mug').addEventListener('click', function () { say('Still warm. Drink up.'); });

  /* ---------- Gentle parallax on the hero ---------- */
  var hero = document.querySelector('.hero');
  var layers = Array.prototype.slice.call(hero.querySelectorAll('[data-depth]'));
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  if (fine && !reduce && layers.length) {
    var raf = null, px = 0, py = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - .5;
      py = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    hero.addEventListener('pointerleave', function () { px = 0; py = 0; if (!raf) raf = requestAnimationFrame(apply); });
    function apply() {
      raf = null;
      layers.forEach(function (el) {
        var d = Number(el.getAttribute('data-depth')) || 0;
        el.style.transform = 'translate(' + (px * d).toFixed(1) + 'px,' + (py * d).toFixed(1) + 'px)';
      });
    }
  }

  /* ---------- Scroll reveals + draw-on strokes ---------- */
  var watched = document.querySelectorAll('.reveal, .draw');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add(en.target.classList.contains('draw') ? 'is-drawn' : 'is-in');
        if (en.target.classList.contains('reveal')) en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
    Array.prototype.forEach.call(watched, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(watched, function (el) { el.classList.add('is-in', 'is-drawn'); });
  }

  /* ---------- Feature tabs (journal) ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.j-tab'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = $(t.getAttribute('aria-controls'));
      panel.hidden = !on;
      if (on) {
        var art = panel.querySelector('.draw');
        if (art) { art.classList.remove('is-drawn'); void art.getBBox(); art.classList.add('is-drawn'); }
      }
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') n = tabs[0];
      else if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); selectTab(n, true); }
    });
  });

  /* ---------- Goal picker ---------- */
  var range = $('goalRange');
  var barsG = $('goalBars');
  var SHAPE = [1.1, .9, 1.2, .8, 1.15, .7, 1.15];   // a believable, uneven week
  var COLORS = ['#B85F43', '#D99B75', '#82917A', '#B85F43', '#D99B75', '#82917A', '#B85F43'];
  var MAX_H = 165;                                  // px of chart height
  var bars = SHAPE.map(function (_, i) {
    var r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    r.setAttribute('x', 28 + i * 40); r.setAttribute('y', 190 - MAX_H);
    r.setAttribute('width', 32); r.setAttribute('height', MAX_H); r.setAttribute('rx', 3);
    r.setAttribute('fill', COLORS[i]); r.setAttribute('stroke-width', 2);
    r.setAttribute('class', 'goal-bar');
    r.style.transitionDelay = (i * 0.03) + 's';
    barsG.appendChild(r);
    return r;
  });

  var startGoal = hasStore ? Store.getGoal() : 10;
  if (startGoal > Number(range.max)) range.max = Math.ceil(startGoal);
  range.value = startGoal;

  function fmtPerDay(hours) {
    var mins = Math.round(hours * 60 / 7);
    var h = Math.floor(mins / 60), m = mins % 60;
    var parts = [];
    if (h) parts.push(h + ' h');
    if (m || !h) parts.push(m + ' m');
    return 'about ' + parts.join(' ') + ' a day';
  }
  function mood(h) {
    if (h <= 3) return 'A gentle start. Small and steady wins.';
    if (h <= 8) return 'A relaxed week with room to breathe.';
    if (h <= 15) return 'A solid, steady week.';
    if (h <= 25) return 'Serious mode. Schedule your breaks too.';
    return 'Exam season energy. Go easy on yourself.';
  }
  function updateGoal() {
    var h = Number(range.value);
    var max = Number(range.max), min = Number(range.min);
    $('goalBig').textContent = h % 1 === 0 ? h.toFixed(0) : h.toFixed(1);
    $('goalPerDay').textContent = fmtPerDay(h);
    $('goalMood').textContent = mood(h);
    range.style.setProperty('--fill', ((h - min) / (max - min) * 100) + '%');
    range.setAttribute('aria-valuetext', h + ' hours per week');
    var perDayMax = 30 / 7 * 1.2;   // bars top out around 30 h/week
    bars.forEach(function (b, i) {
      var s = Math.max(.03, Math.min(1, (h / 7) * SHAPE[i] / perDayMax));
      b.style.transform = 'scaleY(' + s.toFixed(3) + ')';
    });
  }
  range.addEventListener('input', updateGoal);
  updateGoal();

  $('goalSave').addEventListener('click', function () {
    if (hasStore) {
      var res = Store.setGoal(range.value);
      if (!res.ok) { $('goalMood').textContent = res.error; return; }
    }
    $('goalSave').textContent = 'Saved! Opening\u2026';
    enter('dashboard.html');
  });
})();
