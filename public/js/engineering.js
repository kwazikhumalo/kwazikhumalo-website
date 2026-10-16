/* KHUMALO — engineering: system tabs and the interactive gated shifter. */
(function () {
  'use strict';
  var KH = window.KH, $ = KH.$, $$ = KH.$$;

  /* ---- Tabs (keyboard: arrows, Home, End) ---- */
  var tabs = $$('.sys-tabs [role="tab"]');
  function select(t, focus) {
    tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = null;
      if (k === 'ArrowDown' || k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (k === 'ArrowUp' || k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (k === 'Home') n = tabs[0]; if (k === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); select(n, true); }
    });
  });

  /* ---- The gate ---- */
  var svg = $('#gate'); if (!svg) return;
  var lever = $('#lever'), out = $('#gearNow'), keys = $$('.gate-keys button');
  var NY = 150, TOP = 65, BOT = 235;
  var SLOTS = [{ x: 83, top: 'R', bot: null }, { x: 150, top: '1', bot: '2' }, { x: 250, top: '3', bot: '4' }, { x: 317, top: '5', bot: '6' }];
  var pos = { x: 200, y: NY }, gear = 'N', anim = 0;

  function place() { lever.setAttribute('transform', 'translate(' + pos.x.toFixed(1) + ' ' + pos.y.toFixed(1) + ')'); }
  function setGear(g) {
    if (g === gear) return; gear = g; out.textContent = g;
    keys.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.g === g ? 'true' : 'false'); });
  }
  function slotAt(x) { for (var i = 0; i < SLOTS.length; i++) if (Math.abs(SLOTS[i].x - x) < 3) return SLOTS[i]; return null; }
  function gearFor(p) {
    var s = slotAt(p.x); if (!s) return 'N';
    if (p.y < TOP + 8 && s.top) return s.top; if (p.y > BOT - 8 && s.bot) return s.bot; return 'N';
  }
  /* constrain a point to the gate: inside a slot you can only move along it */
  function constrain(t) {
    var inSlot = slotAt(pos.x) && Math.abs(pos.y - NY) > 3;
    if (inSlot) { var s = slotAt(pos.x); return { x: s.x, y: Math.max(s.top ? TOP : NY, Math.min(s.bot ? BOT : NY, t.y)) }; }
    var best = { x: Math.max(83, Math.min(317, t.x)), y: NY }, bd = Math.hypot(best.x - t.x, best.y - t.y);
    SLOTS.forEach(function (s) {
      if (Math.abs(t.x - s.x) > 34) return;
      var y = Math.max(s.top ? TOP : NY, Math.min(s.bot ? BOT : NY, t.y)), d = Math.hypot(s.x - t.x, y - t.y) * 0.7;
      if (d < bd) { bd = d; best = { x: s.x, y: y }; }
    });
    return best;
  }
  function pt(e) { var r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 400, y: (e.clientY - r.top) / r.height * 300 }; }
  function tween(path, done) {
    cancelAnimationFrame(anim); var i = 0;
    (function step() {
      if (i >= path.length) { if (done) done(); return; }
      var t = path[i], dx = t.x - pos.x, dy = t.y - pos.y;
      if (KH.reduce || Math.hypot(dx, dy) < 1.2) { pos = { x: t.x, y: t.y }; i++; }
      else { pos.x += dx * 0.28; pos.y += dy * 0.28; }
      place(); setGear(gearFor(pos)); anim = requestAnimationFrame(step);
    })();
  }
  function release() {
    var s = slotAt(pos.x);
    if (s && pos.y < NY - 30 && s.top) tween([{ x: s.x, y: TOP }]);
    else if (s && pos.y > NY + 30 && s.bot) tween([{ x: s.x, y: BOT }]);
    else tween([{ x: pos.x, y: NY }]);
  }
  var drag = false;
  lever.addEventListener('pointerdown', function (e) { drag = true; cancelAnimationFrame(anim); lever.style.cursor = 'grabbing'; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
  svg.addEventListener('pointermove', function (e) { if (!drag) return; pos = constrain(pt(e)); place(); setGear(gearFor(pos)); });
  svg.addEventListener('pointerup', function () { if (!drag) return; drag = false; lever.style.cursor = 'grab'; release(); });
  svg.addEventListener('pointercancel', function () { drag = false; release(); });

  keys.forEach(function (b) {
    b.addEventListener('click', function () {
      var g = b.dataset.g, path = [{ x: pos.x, y: NY }];
      if (g === 'N') { path.push({ x: 200, y: NY }); }
      else SLOTS.forEach(function (s) { if (s.top === g || s.bot === g) { path.push({ x: s.x, y: NY }); path.push({ x: s.x, y: s.top === g ? TOP : BOT }); } });
      tween(path);
    });
  });
  place(); setGear('N'); keys[keys.length - 1].setAttribute('aria-pressed', 'true');
})();
