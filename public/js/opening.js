/* KHUMALO — the opening film: a silent loop of Western Cape landscapes behind the wordmark.
   Phones get the 960 px version, desktops 1600 px; MP4, or WebM where H.264 is missing. If the host
   cannot stream video, the file is loaded whole and played from memory. It plays only while the
   opening is on screen. The Pause button stops it (remembered as kh.film). Data-saver keeps the still frame. */
(function () {
  'use strict';
  var box = document.getElementById('openingFilm'); if (!box) return;
  var v = box.querySelector('video'), btn = document.getElementById('filmBtn'), hero = box.closest('section');
  if (!v || (navigator.connection && navigator.connection.saveData)) { if (v) v.removeAttribute('autoplay'); return; }
  var store = function (k, val) { try { if (val === undefined) return localStorage.getItem(k); localStorage.setItem(k, val); } catch (e) { return null; } };
  var paused = store('kh.film') === 'paused', inView = true, started = false;

  var big = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1) > 1400 && innerWidth > 900;
  var src = big ? v.dataset.lg : v.dataset.sm;
  if (!v.canPlayType('video/mp4; codecs="avc1.640028"')) src = src.replace(/\.mp4$/, '.webm');
  v.muted = true; v.setAttribute('muted', '');
  if (paused) v.removeAttribute('autoplay');
  v.src = src;

  function play() { if (paused || !inView) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function show() {
    if (!btn) return; btn.hidden = false;
    btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    btn.setAttribute('aria-label', paused ? 'Play the film' : 'Pause the film');
    btn.querySelector('.fb-l').textContent = paused ? 'Play' : 'Pause';
  }
  v.addEventListener('playing', function () { started = true; box.classList.add('is-playing'); });
  // some hosts don't stream video: load the whole file and play it from memory
  setTimeout(function () {
    if (started || paused || !inView) return;
    fetch(src).then(function (r) { return r.ok ? r.blob() : Promise.reject(); })
      .then(function (b) { if (!started) { v.src = URL.createObjectURL(b); play(); } }).catch(function () {});
  }, 3500);
  if (btn) btn.addEventListener('click', function () {
    paused = !paused; store('kh.film', paused ? 'paused' : 'playing'); show();
    if (paused) v.pause(); else { box.classList.add('is-playing'); play(); }
  });
  // a first tap starts it where autoplay is blocked (for example iPhone Low Power Mode)
  var first = function () { ['pointerdown', 'keydown'].forEach(function (t) { removeEventListener(t, first, true); }); play(); };
  ['pointerdown', 'keydown'].forEach(function (t) { addEventListener(t, first, true); });
  new IntersectionObserver(function (es) { inView = es[0].isIntersecting; inView ? play() : v.pause(); }, { threshold: 0.05 }).observe(hero);
  document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); else play(); });
  show(); play();
})();
