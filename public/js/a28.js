/* KHUMALO — Project A28 studio viewer.
   Modes: Angles (renders + film stills), Approach (drag the camera through the studio
   film), and 3D, which appears automatically when assets/models/a28.glb exists. */
(function () {
  'use strict';
  var KH = window.KH, $ = KH.$, $$ = KH.$$;
  var stage = $('#stStage'); if (!stage) return;

  var ANGLES = [
    { key: 'three', name: 'Three-quarter', src: 'assets/a28/a28-front.webp', alt: 'Project A28 front three-quarter render' },
    { key: 'profile', name: 'Profile', src: 'assets/a28/a28-side.webp', alt: 'Project A28 side profile render', spots: true, contain: true },
    { key: 'face', name: 'The face', src: 'assets/a28/still-face.jpg', alt: 'Project A28 head-on with headlights lit' },
    { key: 'lights', name: 'Lights on', src: 'assets/a28/still-lights.jpg', alt: 'Project A28 with headlights on' },
    { key: 'stance', name: 'Stance', src: 'assets/a28/still-stance.jpg', alt: 'Project A28 front three-quarter in the studio' },
    { key: 'flank', name: 'The flank', src: 'assets/a28/still-flank.jpg', alt: 'Project A28 flank catching the light' },
    { key: 'crest', name: 'The crest', src: 'assets/a28/still-crest.jpg', alt: 'The Khumalo crest on the bonnet' },
    { key: 'studio', name: 'Studio profile', src: 'assets/a28/still-profile.jpg', alt: 'Project A28 side profile under a studio softbox' }
  ];
  var SPOTS = [
    ['Headlights', 'Shaped after the human eye', 'Almond-shaped lamps give the car a calm, slightly mysterious face rather than an aggressive one.'],
    ['Gold lines', 'Jewellery on a body', 'Gold pinstripes trace the bonnet, waist and window line, drawing the eye along every curve.'],
    ['Cabin', 'A sanctuary inside', 'Natural leather, hand-stitched, with tactile analogue controls and real materials throughout.'],
    ['Wheels', 'Bronze and gold', 'Warm metallic wheels tie the exterior to the accent metals used across the car.'],
    ['Rear haunch', 'The human silhouette', 'The waist tapers behind the doors and the rear flares like a hip, shaping the stance.']
  ];

  var anglesEl = $('#stAngles'), thumbs = $('#stThumbs'), spots = $('#stSpots'), card = $('#spotCard');
  var nameEl = $('#stName'), idxEl = $('#stIdx'), canvas = $('#stCanvas'), scrub = $('#stScrub'), range = $('#stRange'), threeEl = $('#stThree');
  var at = 0, mode = 'angles', imgs = [];

  /* ---- Angles ---- */
  ANGLES.forEach(function (a, i) {
    var im = document.createElement('img'); im.alt = a.alt; im.decoding = 'async'; if (i > 1) im.loading = 'lazy';
    im.src = a.src; if (a.contain) im.className = 'contain'; anglesEl.appendChild(im); imgs.push(im);
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', a.name);
    b.innerHTML = '<img src="' + a.src + '" alt="" loading="lazy">';
    b.addEventListener('click', function () { setMode('angles'); show(i); });
    thumbs.appendChild(b);
  });
  function show(i) {
    at = (i + ANGLES.length) % ANGLES.length;
    imgs.forEach(function (im, k) { im.classList.toggle('on', k === at); });
    $$('button', thumbs).forEach(function (b, k) { b.setAttribute('aria-selected', k === at ? 'true' : 'false'); });
    nameEl.textContent = ANGLES[at].name; idxEl.textContent = pad(at + 1) + ' / ' + pad(ANGLES.length);
    spots.hidden = !(ANGLES[at].spots && mode === 'angles'); closeSpot();
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  $('#stPrev').addEventListener('click', function () { if (mode !== 'angles') setMode('angles'); show(at - 1); });
  $('#stNext').addEventListener('click', function () { if (mode !== 'angles') setMode('angles'); show(at + 1); });
  stage.addEventListener('keydown', function (e) {
    if (mode === 'angles' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); show(at + (e.key === 'ArrowRight' ? 1 : -1)); }
    if (mode === 'approach' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); setFrame(+range.value + (e.key === 'ArrowRight' ? 2 : -2)); }
  });
  /* swipe between angles on touch */
  var sx = null;
  stage.addEventListener('touchstart', function (e) { if (mode === 'angles') sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); });

  /* ---- Hotspots ---- */
  function closeSpot() { card.hidden = true; $$('.spot', spots).forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); }
  $$('.spot', spots).forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation(); var open = b.getAttribute('aria-expanded') === 'true'; closeSpot(); if (open) return;
      var s = SPOTS[+b.dataset.spot]; b.setAttribute('aria-expanded', 'true');
      card.innerHTML = '<span class="eyebrow">' + pad(+b.dataset.spot + 1) + ' · ' + s[0] + '</span><h3>' + s[1] + '</h3><p>' + s[2] + '</p>';
      var x = parseFloat(b.style.left), y = parseFloat(b.style.top);
      card.style.left = x > 60 ? '' : 'calc(' + x + '% + 26px)'; card.style.right = x > 60 ? 'calc(' + (100 - x) + '% + 26px)' : '';
      card.style.top = 'calc(' + Math.min(y, 60) + '% - 60px)'; card.hidden = false;
    });
  });

  /* ---- Approach: drag through the film ---- */
  var F = KH.frames || [], fr = [], ctx = canvas.getContext('2d'), loadedAll = false, cur = -1;
  function loadFrames() { if (loadedAll) return; loadedAll = true; [8, 4, 2, 1].forEach(function (st) { for (var i = 0; i < F.length; i += st) if (!fr[i]) { var im = new Image(); im.src = F[i]; im.onload = function () { if (cur < 0) draw(+range.value); }; fr[i] = im; } }); }
  function nearest(i) { for (var k = 0; k < F.length; k++) { var a = fr[i - k], b = fr[i + k]; if (a && a.complete && a.naturalWidth) return a; if (b && b.complete && b.naturalWidth) return b; } return null; }
  function draw(i) {
    var r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), W = Math.round(r.width * d), H = Math.round(r.height * d);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    var im = nearest(i); if (!im) return; var s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); cur = i;
  }
  function setFrame(i) { i = Math.max(0, Math.min(F.length - 1, Math.round(i))); range.value = i; requestAnimationFrame(function () { draw(i); }); }
  range.max = F.length - 1;
  range.addEventListener('input', function () { setFrame(+range.value); });
  var dragging = false, dx0 = 0, v0 = 0;
  canvas.addEventListener('pointerdown', function (e) { dragging = true; dx0 = e.clientX; v0 = +range.value; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', function (e) { if (!dragging) return; var w = canvas.getBoundingClientRect().width; setFrame(v0 + (e.clientX - dx0) / w * F.length * 1.2); });
  canvas.addEventListener('pointerup', function () { dragging = false; });
  canvas.addEventListener('pointercancel', function () { dragging = false; });

  /* ---- 3D (model-viewer), only if a model has been supplied ---- */
  var MODEL = KH.data && KH.data.model3d, threeBtn = $('.st-mode[data-mode="three"]'), mv = null;
  function webgl() { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  if (MODEL && webgl()) threeBtn.hidden = false;
  function loadThree() {
    if (mv) return;
    threeEl.innerHTML = '<p class="st-msg label">Loading 3D model…</p>';
    var s = document.createElement('script'); s.type = 'module'; s.src = 'vendor/model-viewer.min.js'; document.head.appendChild(s);
    mv = document.createElement('model-viewer');
    mv.setAttribute('src', MODEL); mv.setAttribute('alt', 'Interactive 3D model of Project A28');
    mv.setAttribute('poster', 'assets/a28/a28-front.webp'); mv.setAttribute('camera-controls', ''); mv.setAttribute('touch-action', 'pan-y');
    mv.setAttribute('interaction-prompt', 'none'); mv.setAttribute('shadow-intensity', '1'); mv.setAttribute('exposure', '1.05');
    mv.setAttribute('environment-image', 'neutral'); mv.setAttribute('camera-orbit', '35deg 78deg auto'); mv.setAttribute('min-camera-orbit', 'auto 40deg auto'); mv.setAttribute('max-camera-orbit', 'auto 92deg auto');
    if (KH.reduce) mv.setAttribute('interpolation-decay', '1');
    mv.addEventListener('load', function () { var m = threeEl.querySelector('.st-msg'); if (m) m.remove(); KH.mv = mv; document.dispatchEvent(new CustomEvent('kh:model', { detail: mv })); });
    mv.addEventListener('error', function () { threeEl.innerHTML = '<p class="st-msg label">The 3D model could not be loaded. Showing the studio views instead.</p>'; setTimeout(function () { setMode('angles'); }, 2200); });
    threeEl.appendChild(mv);
  }

  /* ---- Modes ---- */
  function setMode(m) {
    mode = m;
    $$('.st-mode').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.mode === m ? 'true' : 'false'); });
    anglesEl.hidden = m !== 'angles'; canvas.hidden = m !== 'approach'; scrub.hidden = m !== 'approach'; threeEl.hidden = m !== 'three';
    spots.hidden = !(m === 'angles' && ANGLES[at].spots);
    $('#stPrev').hidden = $('#stNext').hidden = m === 'three';
    if (m === 'approach') { loadFrames(); nameEl.textContent = 'The approach'; idxEl.textContent = 'Drag to move'; setFrame(+range.value); }
    if (m === 'angles') show(at);
    if (m === 'three') { loadThree(); nameEl.textContent = 'Project A28 · 3D'; idxEl.textContent = 'Drag to rotate · pinch to zoom'; }
  }
  $$('.st-mode').forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
  $('#stReset').addEventListener('click', function () {
    if (mode === 'angles') show(0); else if (mode === 'approach') setFrame(0);
    else if (mv) { mv.cameraOrbit = '35deg 78deg auto'; mv.fieldOfView = 'auto'; mv.jumpCameraToGoal && mv.jumpCameraToGoal(); }
  });
  var fullBtn = $('#stFull');
  if (!stage.requestFullscreen) fullBtn.hidden = true;
  fullBtn.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen().catch(function () {}); });
  window.addEventListener('resize', function () { if (mode === 'approach') draw(+range.value); });

  setMode('angles');
})();
