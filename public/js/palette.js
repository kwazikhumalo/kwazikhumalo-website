/* KHUMALO — Our first car: tap a paint sample to swing the light across it (hover does the same with a mouse). */
(function () {
  'use strict';
  document.querySelectorAll('.tiles-p .tile-img').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  });
})();
