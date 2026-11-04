/* KHUMALO — the opening film: a silent loop of Western Cape landscapes behind the wordmark.
   Phones get the lighter 960 px version; data-saver and reduced-motion visitors keep the still frame.
   It only plays while the opening is on screen. */
(function () {
  'use strict';
  var box = document.getElementById('openingFilm'); if (!box) return;
  var v = box.querySelector('video'); if (!v) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  var big = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1) > 1400 && innerWidth > 900;
  var src = big ? v.dataset.lg : v.dataset.sm;
  if (!v.canPlayType('video/mp4; codecs="avc1.640028"')) src = src.replace(/\.mp4$/, '.webm');  // browsers without H.264
  v.src = src;
  v.muted = true;
  v.addEventListener('playing', function () { box.classList.add('is-playing'); }, { once: true });
  var tryPlay = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
  new IntersectionObserver(function (es) { es[0].isIntersecting ? tryPlay() : v.pause(); }, { threshold: 0.05 }).observe(box);
  document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); });
})();
