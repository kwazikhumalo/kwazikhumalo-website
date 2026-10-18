/* KHUMALO — home: the short film and the 3D walk-around. */
(function () {
  'use strict';
  var KH = window.KH;

  /* ---------- Short film: loads only when asked for ---------- */
  var cv = document.getElementById('cineVideo'), cp = document.getElementById('cinePlay');
  if (cv && cp) {
    cp.addEventListener('click', function () {
      var small = window.innerWidth < 900 || (navigator.connection && navigator.connection.saveData);
      if (!cv.src) cv.src = small ? cv.dataset.srcSmall : cv.dataset.src;
      cp.hidden = true; cv.controls = true; cv.play().catch(function () {}); cv.focus();
    });
    cv.addEventListener('play', function () { cp.hidden = true; cv.controls = true; });
  }

  /* ---------- 3D walk-around, only when a model has been supplied ---------- */
  var MODEL = KH.data && KH.data.model3d, walk = document.getElementById('walk');
  if (MODEL && walk) {
    walk.hidden = false;
    var stageEl = document.getElementById('walkStage'), started = false;
    var start = function () {
      if (started) return; started = true;
      var s = document.createElement('script'); s.type = 'module'; s.src = 'vendor/model-viewer.min.js'; document.head.appendChild(s);
      var mv = document.createElement('model-viewer');
      [['src', MODEL], ['alt', 'Interactive 3D model of Project A28'], ['poster', 'assets/a28/a28-front.webp'], ['camera-controls', ''], ['touch-action', 'pan-y'],
       ['auto-rotate', ''], ['auto-rotate-delay', '1200'], ['rotation-per-second', '12deg'], ['interaction-prompt', 'none'], ['shadow-intensity', '1.1'],
       ['exposure', '1.1'], ['environment-image', 'neutral'], ['camera-orbit', '35deg 76deg auto'], ['min-camera-orbit', 'auto 40deg auto'], ['max-camera-orbit', 'auto 90deg auto']]
        .forEach(function (a) { mv.setAttribute(a[0], a[1]); });
      if (KH.reduce) mv.removeAttribute('auto-rotate');
      mv.addEventListener('load', function () { var m = stageEl.querySelector('.walk-msg'); if (m) m.remove(); KH.mv = mv; document.dispatchEvent(new CustomEvent('kh:model', { detail: mv })); });
      mv.addEventListener('error', function () { stageEl.innerHTML = '<p class="label walk-msg">The 3D model could not be loaded right now.</p>'; });
      stageEl.appendChild(mv);
    };
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '300px' }); io.observe(walk); } else start();

    /* Paint the body: tint the model's base colour where the material allows it. */
    var paints = (KH.data.atelier && KH.data.atelier.groups[0].options) || [], wrap = document.getElementById('walkPaints');
    var hexToRgb = function (h) { h = (h || '#0d0d0d').replace('#', ''); return [0, 2, 4].map(function (i) { return Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2); }); };
    var base = null;
    var apply = function (hex) {
      var mv = KH.mv; if (!mv || !mv.model) return;
      var mats = mv.model.materials; if (!mats || !mats.length) return;
      var named = mats.filter(function (m) { return /KH_Paint/i.test(m.name); });
      var target = named.length ? named : mats.slice(0, 1);
      if (!base) base = target.map(function (m) { return m.pbrMetallicRoughness.baseColorFactor.slice(); });
      target.forEach(function (m, i) {
        if (!hex) { m.pbrMetallicRoughness.setBaseColorFactor(base[i]); return; }
        var c = hexToRgb(hex); m.pbrMetallicRoughness.setBaseColorFactor([c[0] * 2.2, c[1] * 2.2, c[2] * 2.2, 1].map(function (v, j) { return j === 3 ? 1 : Math.min(1, v); }));
      });
    };
    if (wrap) paints.forEach(function (o, i) {
      var l = document.createElement('label'); l.title = o.name;
      l.innerHTML = '<input type="radio" name="walkPaint" value="' + o.id + '"' + (i ? '' : ' checked') + '><span><i class="sw" style="background:' + (o.hex || '#0d0d0d') + '"></i>' + o.name + '</span>';
      l.querySelector('input').addEventListener('change', function () { apply(i ? o.hex : null); });
      wrap.appendChild(l);
    });
  }
})();
