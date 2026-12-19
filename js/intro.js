/* StudySprint — opening animation.
   Plays once per browser session on the dashboard, then removes itself.
   It does not read or change any study data. */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('ss-intro')) return;

  try { sessionStorage.setItem('ss-intro-seen', '1'); } catch (e) { /* storage blocked: still fine */ }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOLD = reduce ? 1500 : 4000;   // ms before the intro lifts away
  var OUT  = reduce ? 300 : 550;     // ms for the exit fade

  var scene =
    '<svg class="ss-intro-scene" viewBox="0 0 360 250" role="img" aria-label="A study desk with a notebook, pencil and lamp">' +
      '<defs><filter id="ssRough" x="-5%" y="-5%" width="110%" height="110%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="4"/>' +
        '<feDisplacementMap in="SourceGraphic" scale="1.6"/>' +
      '</filter></defs>' +
      '<g filter="url(#ssRough)" stroke="#35312D" stroke-linecap="round" stroke-linejoin="round">' +
        /* backdrop blob */
        '<path class="ss-blob" fill="#D99B75" fill-opacity=".26" stroke="none" d="M96 72 C130 30 238 26 276 70 C312 110 300 170 252 186 C200 204 120 200 88 168 C60 140 66 106 96 72 Z"/>' +
        /* desk */
        '<path class="ss-board" fill="#D99B75" stroke-width="2.2" d="M22 177 Q180 173 338 178 L336 190 Q180 187 24 191 Z"/>' +
        '<path class="ss-leg" fill="none" stroke-width="3.2" d="M46 191 L48 236"/>' +
        '<path class="ss-leg" fill="none" stroke-width="3.2" d="M314 190 L311 236"/>' +
        /* light cone (sits behind the notebook) */
        '<path class="ss-cone" fill="#F2D3B6" fill-opacity=".85" stroke="none" d="M108 113 L139 108 L250 176 L116 177 Z"/>' +
        /* lamp */
        '<g class="ss-lamp">' +
          '<path fill="#35312D" stroke-width="2" d="M57 177 Q59 166 80 165 Q101 166 103 177 Z"/>' +
          '<path fill="none" stroke-width="4" d="M80 166 L69 124 L103 96"/>' +
          '<circle cx="69" cy="124" r="3.6" fill="#F7F0E8" stroke-width="1.8"/>' +
          '<circle class="ss-glow" cx="123" cy="114" r="11" fill="#F7F0E8" stroke="none" opacity=".9"/>' +
          '<circle class="ss-bulb" cx="123" cy="112" r="5" fill="#CDBFAE" stroke-width="1.6"/>' +
          '<path fill="#82917A" stroke-width="2.2" d="M98 92 Q110 78 127 86 L140 108 Q122 118 107 113 Z"/>' +
          '<circle cx="103" cy="96" r="3.6" fill="#F7F0E8" stroke-width="1.8"/>' +
        '</g>' +
        /* notebook */
        '<g class="ss-book"><g transform="rotate(-3 207 175)">' +
          '<rect x="173" y="106" width="78" height="69" rx="3" fill="#F7F0E8" stroke-width="2"/>' +
          '<rect x="167" y="103" width="78" height="72" rx="3" fill="#B85F43" stroke-width="2.2"/>' +
          '<path fill="none" stroke-width="2" d="M177 104 L177 174"/>' +
          '<path fill="none" stroke="#F7F0E8" stroke-width="2.2" d="M236 104 L236 174"/>' +
          '<rect x="187" y="114" width="44" height="11" rx="1.5" fill="#F7F0E8" stroke-width="1.6"/>' +
          '<path fill="none" stroke-width="1.4" d="M193 119.5 L222 119.5"/>' +
          '<circle class="ss-badge" cx="208" cy="150" r="12.5" fill="#F7F0E8" stroke-width="1.8"/>' +
          '<path class="ss-check" fill="none" stroke="#82917A" stroke-width="3.4" d="M201.5 150.5 L206.5 155.5 L215 144.5"/>' +
        '</g></g>' +
        /* pencil */
        '<g class="ss-pencil"><g transform="rotate(-5 290 172)">' +
          '<rect x="253" y="167" width="8" height="8" rx="2" fill="#B85F43" stroke-width="1.6"/>' +
          '<rect x="260" y="167" width="5" height="8" fill="#D99B75" stroke-width="1.6"/>' +
          '<rect x="265" y="167" width="43" height="8" fill="#82917A" stroke-width="1.8"/>' +
          '<path fill="#F7F0E8" stroke-width="1.6" d="M308 167 L323 171 L308 175 Z"/>' +
          '<path fill="#35312D" stroke="none" d="M318 169.7 L323 171 L318 172.3 Z"/>' +
        '</g></g>' +
      '</g>' +
    '</svg>';

  var word =
    '<div class="ss-intro-word">' +
      '<img class="ss-intro-logo" src="assets/logo-text.png" alt="" width="840" height="271" />' +
      '<p class="ss-intro-tag">Make every hour count.</p>' +
    '</div>';

  var overlay = document.createElement('div');
  overlay.className = 'ss-intro';
  overlay.setAttribute('aria-hidden', 'true');   // decorative; the dashboard stays readable underneath
  overlay.innerHTML = '<div class="ss-intro-stage">' + scene + word + '</div>' +
    '<p class="ss-intro-skip">Click or tap to skip</p>';
  document.body.appendChild(overlay);

  root.classList.add('ss-intro-lock');
  root.classList.remove('ss-intro');

  var done = false;
  function finish() {
    if (done) return;
    done = true;
    overlay.classList.add('is-out');
    root.classList.add('ss-reveal');
    setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      root.classList.remove('ss-intro-lock');
    }, OUT);
    setTimeout(function () { root.classList.remove('ss-reveal'); }, OUT + 700);
    document.removeEventListener('keydown', finish);
  }

  var timer = setTimeout(finish, HOLD);
  overlay.addEventListener('click', function () { clearTimeout(timer); finish(); });
  document.addEventListener('keydown', function onKey() { clearTimeout(timer); finish(); document.removeEventListener('keydown', onKey); });
})();
