/* KHUMALO — scroll-driven approach sequence (camera pulls back from the headlight). */
(function () {
  'use strict';
  var KH = window.KH; var sec = document.getElementById('approach'); if (!sec || !KH.frames) return;
  var cv = document.getElementById('apCanvas'), ctx = cv.getContext('2d');
  var F = KH.frames, imgs = new Array(F.length), caps = KH.$$('.ap-cap', sec);
  var bar = document.getElementById('apBar'), num = document.getElementById('apNum');
  var cur = -1, want = 0, raf = 0, all = false;
  if (KH.reduce) { cv.hidden = true; caps.forEach(function (c, k) { c.classList.toggle('on', k === caps.length - 1); }); return; }

  function size() { var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); cur = -1; draw(); }
  function nearest(i) { for (var k = 0; k < F.length; k++) { var a = imgs[i - k], b = imgs[i + k]; if (a && a.complete && a.naturalWidth) return a; if (b && b.complete && b.naturalWidth) return b; } return null; }
  function draw() {
    raf = 0; if (want === cur) return; var im = nearest(want); if (!im) return;
    var W = cv.width, H = cv.height, iw = im.naturalWidth, ih = im.naturalHeight;
    var s = Math.max(W / iw, Math.min(H / ih, W / iw * 1.8)), w = iw * s, h = ih * s;
    ctx.fillStyle = '#101110'; ctx.fillRect(0, 0, W, H); ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); cur = want;
  }
  function load(i) { if (imgs[i]) return; var im = new Image(); im.decoding = 'async'; im.onload = function () { if (Math.abs(i - want) < 3) { cur = -1; draw(); } }; im.src = F[i]; imgs[i] = im; }
  function loadAll() { if (all) return; all = true; [8, 4, 2, 1].forEach(function (st) { for (var i = 0; i < F.length; i += st) load(i); }); }
  function onScroll() {
    var r = sec.getBoundingClientRect(), span = sec.offsetHeight - innerHeight, p = Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
    want = Math.round(p * (F.length - 1)); if (!raf) raf = requestAnimationFrame(draw);
    var idx = 0; caps.forEach(function (c, k) { if (p >= parseFloat(c.dataset.at)) idx = k; });
    caps.forEach(function (c, k) { c.classList.toggle('on', k === idx); });
    num.textContent = '0' + (idx + 1); bar.style.width = (p * 100).toFixed(1) + '%';
    if (r.top < innerHeight * 2.5) loadAll();
  }
  load(0);
  window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', size); size(); onScroll();
})();
