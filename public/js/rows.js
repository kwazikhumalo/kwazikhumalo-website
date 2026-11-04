/* KHUMALO — Previous / Next for horizontal rows of tiles (they also swipe and scroll). */
(function () {
  'use strict';
  document.querySelectorAll('.row-btn').forEach(function (b) {
    var row = document.getElementById(b.dataset.row); if (!row) return;
    b.addEventListener('click', function () {
      var tile = row.querySelector('li'), step = tile ? tile.getBoundingClientRect().width + 16 : row.clientWidth * 0.8;
      row.scrollBy({ left: step * Number(b.dataset.dir) * (window.innerWidth > 700 ? 2 : 1), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    var sync = function () {
      var max = row.scrollWidth - row.clientWidth - 2;
      if (b.dataset.dir === '-1') b.disabled = row.scrollLeft <= 2; else b.disabled = row.scrollLeft >= max;
    };
    row.addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); sync();
  });
})();
