/* KHUMALO — the opening: a silent film of Western Cape landscapes, and calm piano that belongs to it.
   Film: phones get the 960 px version, desktops 1600 px; MP4, or WebM where H.264 is missing. If the
   host cannot stream it, the file is loaded whole and played from memory. Reduced motion and
   data-saver keep the still frame. It only plays while the opening is on screen.
   Music (Satie, Gymnopédie No. 1): browsers allow sound only after a tap, click or key press, so it
   fades in on the first one while the opening is on screen, fades out when you scroll past, and the
   Sound button turns it off (remembered as kh.music). Home page only. */
(function () {
  'use strict';
  var box = document.getElementById('openingFilm'); if (!box) return;
  var hero = box.closest('section'), v = box.querySelector('video');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saver = !!(navigator.connection && navigator.connection.saveData);
  var inView = true;

  /* ---------- film ---------- */
  var filmOn = v && !reduced && !saver, started = false;
  function play() { if (!filmOn || !inView) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if (filmOn) {
    var big = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1) > 1400 && innerWidth > 900;
    var src = big ? v.dataset.lg : v.dataset.sm;
    if (!v.canPlayType('video/mp4; codecs="avc1.640028"')) src = src.replace(/\.mp4$/, '.webm');
    v.muted = true; v.setAttribute('muted', ''); v.src = src;
    v.addEventListener('playing', function () { started = true; box.classList.add('is-playing'); });
    // some hosts don't stream video (no byte ranges): load the whole file and play it from memory
    setTimeout(function () {
      if (started || !inView) return;
      fetch(src).then(function (r) { return r.ok ? r.blob() : Promise.reject(); })
        .then(function (b) { if (!started) { v.src = URL.createObjectURL(b); play(); } }).catch(function () {});
    }, 3500);
    play();
  } else if (v) { v.removeAttribute('autoplay'); }

  /* ---------- music ---------- */
  var btn = document.getElementById('openingSound'), audio = null, want = false, fadeT = 0, VOL = 0.42;
  var store = function (k, val) { try { if (val === undefined) return localStorage.getItem(k); localStorage.setItem(k, val); } catch (e) { return null; } };
  function fade(to, ms, done) {
    cancelAnimationFrame(fadeT); var from = audio.volume, t0 = performance.now();
    (function step(now) { var k = Math.min(1, (now - t0) / ms); audio.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) fadeT = requestAnimationFrame(step); else if (done) done(); })(t0);
  }
  function show(on) { if (btn) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.classList.toggle('on', on); } }
  function soundOn() {
    if (!btn) return;
    if (!audio) { audio = new Audio(btn.dataset.src); audio.loop = true; audio.volume = 0; }
    want = true; show(true);
    if (!inView) return;
    var p = audio.play(); if (p && p.then) p.then(function () { fade(VOL, 3500); }, function () { show(false); want = false; });
  }
  function soundOff(remember) {
    want = false; show(false); if (remember) store('kh.music', 'off');
    if (audio) fade(0, 700, function () { audio.pause(); });
  }
  if (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (want) soundOff(true); else { store('kh.music', 'on'); soundOn(); }
    });
    var first = function (e) {
      ['pointerdown', 'keydown'].forEach(function (t) { removeEventListener(t, first, true); });
      play();                                                // a tap also starts the film where autoplay is blocked
      if (e.target.closest && e.target.closest('#openingSound')) return;
      if (store('kh.music') !== 'off' && inView) soundOn();
    };
    ['pointerdown', 'keydown'].forEach(function (t) { addEventListener(t, first, true); });
  }

  /* ---------- only while the opening is on screen ---------- */
  new IntersectionObserver(function (es) {
    inView = es[0].isIntersecting;
    if (inView) { play(); if (want && audio) { var p = audio.play(); if (p && p.then) p.then(function () { fade(VOL, 1800); }, function () {}); } }
    else { if (filmOn) v.pause(); if (audio && !audio.paused) fade(0, 900, function () { if (!inView) audio.pause(); }); }
  }, { threshold: 0.12 }).observe(hero);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (filmOn) v.pause(); if (audio) audio.pause(); }
    else if (inView) { play(); if (want && audio) audio.play().catch(function () {}); }
  });
})();
