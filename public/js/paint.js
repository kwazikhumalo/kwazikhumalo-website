/* KHUMALO — paint renderer.
   Recolours the real Project A28 side render. The masks image packs three layers:
   red = bodywork, green = accent metal (pinstripes and wheels), blue = visible leather.
   Shading comes from the original render, so reflections and form are preserved. */
(function () {
  'use strict';
  var KH = window.KH = window.KH || {};
  var BASE = 'assets/atelier/a28-base.webp', MASKS = 'assets/atelier/a28-masks.png';
  var loaded = null;

  function load(src) {
    return new Promise(function (res, rej) { var i = new Image(); i.decoding = 'async'; i.onload = function () { res(i); }; i.onerror = rej; i.src = src; });
  }
  function pixels(img) {
    var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    return x.getImageData(0, 0, c.width, c.height);
  }
  function hex(h) { return h ? [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255] : null; }

  KH.loadPaint = function () {
    if (!loaded) loaded = Promise.all([load(BASE), load(MASKS)]).then(function (r) {
      var b = pixels(r[0]), m = pixels(r[1]); var n = b.width * b.height, g = new Float32Array(n);
      for (var i = 0; i < n; i++) { var j = i * 4; g[i] = (0.299 * b.data[j] + 0.587 * b.data[j + 1] + 0.114 * b.data[j + 2]) / 255; }
      return { w: b.width, h: b.height, base: b.data, mask: m.data, gray: g };
    });
    return loaded;
  };

  /* Draw into a canvas. o = { paint:'#hex'|null, metal:'#hex', leather:'#hex' } */
  KH.paintCar = function (canvas, src, o) {
    var w = src.w, h = src.h; if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
    var ctx = canvas.getContext('2d'), out = ctx.createImageData(w, h), d = out.data;
    var B = src.base, M = src.mask, G = src.gray, P = hex(o.paint), T = hex(o.metal), L = hex(o.leather);
    var lum = P ? 0.2126 * P[0] + 0.7152 * P[1] + 0.0722 * P[2] : 0, lift = 0.30 + 0.42 * lum, gain = 2.6 - lum;
    for (var i = 0, n = w * h; i < n; i++) {
      var j = i * 4, r = B[j] / 255, gg = B[j + 1] / 255, b = B[j + 2] / 255, g = G[i];
      var bm = M[j] / 255, am = M[j + 1] / 255, lm = M[j + 2] / 255;
      if (P && bm > 0) {
        var sh = lift + g * gain; if (sh > 1.05) sh = 1.05;
        var sp = (g - 0.22) * 2.2; sp = sp < 0 ? 0 : sp > 1 ? 1 : sp;
        var pr = sh * P[0], pg = sh * P[1], pb = sh * P[2];
        pr += sp * (1 - pr) * 0.8; pg += sp * (1 - pg) * 0.8; pb += sp * (1 - pb) * 0.8;
        r += (pr - r) * bm; gg += (pg - gg) * bm; b += (pb - b) * bm;
      }
      if (T && am > 0) {
        var al = 0.25 + g * 1.6; if (al > 1) al = 1;
        r += (al * T[0] - r) * am; gg += (al * T[1] - gg) * am; b += (al * T[2] - b) * am;
      }
      if (L && lm > 0) {
        var ll = 0.35 + g * 1.5; if (ll > 1.1) ll = 1.1;
        r += (ll * L[0] - r) * lm; gg += (ll * L[1] - gg) * lm; b += (ll * L[2] - b) * lm;
      }
      d[j] = r * 255; d[j + 1] = gg * 255; d[j + 2] = b * 255; d[j + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
  };
})();
