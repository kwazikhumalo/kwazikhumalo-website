/* KHUMALO — home: "From the hand" (sketch → line → car), the short film, and the 3D walk-around. */
(function () {
  'use strict';
  var KH = window.KH;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var seg = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var mix = function (a, b, t) { return a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }); };

  /* ---------- From the hand ---------- */
  var sec = document.getElementById('fromHand');
  if (sec) {
    var stage = sec.querySelector('.fh-stage'), sketch = sec.querySelector('.fh-sketch'), render = sec.querySelector('.fh-render');
    var svg = sec.querySelector('.fh-lines'), notes = KH.$$('.fh-note', sec), steps = KH.$$('.fh-steps li', sec);
    var groups = [['silhouette', .10, .30], ['wheels', .16, .32], ['spokes', .22, .38], ['pinstripe', .28, .44], ['detail', .30, .52]];
    var paths = [];
    groups.forEach(function (g) {
      var list = svg ? KH.$$('.ln-' + g[0], svg) : [];
      list.forEach(function (el, i) {
        var span = (g[2] - g[1]), st = g[1] + span * 0.55 * (i / Math.max(1, list.length));
        paths.push({ el: el, a: st, b: st + span * 0.45 });
      });
    });
    var paper = [241, 237, 228], night = [16, 17, 16], ink = [21, 22, 20], ivory = [233, 228, 218];
    var last = -1;
    var draw = function (p) {
      if (Math.abs(p - last) < 0.0015) return; last = p;
      var dark = seg(p, .54, .62), flip = dark > .45;
      stage.style.setProperty('--fh-bg', 'rgb(' + mix(paper, night, dark) + ')');
      stage.style.setProperty('--fh-fg', 'rgb(' + (flip ? ivory : ink) + ')');
      stage.style.setProperty('--fh-ln', 'rgb(' + (flip ? ivory : ink) + ')');
      stage.classList.toggle('is-dark', flip);
      sketch.style.opacity = 1 - seg(p, .16, .40);
      paths.forEach(function (q) { q.el.style.strokeDashoffset = 1 - seg(p, q.a, q.b); });
      svg.style.opacity = 1 - seg(p, .84, .96) * .85;
      render.style.opacity = seg(p, .64, .84);
      notes.forEach(function (n, i) { n.classList.toggle('on', p > .30 + i * .05 && p < .62); });
      var k = p < .30 ? 0 : p < .64 ? 1 : 2;
      steps.forEach(function (s, i) { s.classList.toggle('on', i === k); });
    };
    if (KH.reduce) { sec.classList.add('static'); draw(1); }
    else {
      var tick = function () {
        var r = sec.getBoundingClientRect(), total = sec.offsetHeight - window.innerHeight;
        draw(clamp(-r.top / Math.max(1, total)));
      };
      var raf = 0;
      window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; tick(); }); }, { passive: true });
      window.addEventListener('resize', tick); tick();
    }
  }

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
