/* KHUMALO — the atelier configurator.
   State lives in a short build code (e.g. KHA28-014210) that can be shared as a link,
   saved on this device, or sent with an enquiry. */
(function () {
  'use strict';
  var KH = window.KH, $ = KH.$, $$ = KH.$$, A = KH.data.atelier;
  var G = A.groups, ORDER = G.map(function (g) { return g.id; });
  var state = Object.assign({}, A.defaults), src = null, pending = false;
  var canvas = $('#atCanvas');

  function opt(gid, id) { var g = G.filter(function (x) { return x.id === gid; })[0]; return g.options.filter(function (o) { return o.id === id; })[0] || g.options[0]; }

  /* ---- build the option groups ---- */
  var groupsEl = $('#atGroups');
  G.forEach(function (g) {
    var fs = document.createElement('fieldset'); fs.className = 'at-group';
    fs.innerHTML = '<legend><strong>' + g.name + '</strong><span>' + g.note + '</span></legend><div class="at-opts"></div>';
    var box = fs.querySelector('.at-opts');
    g.options.forEach(function (o) {
      var l = document.createElement('label'); l.className = 'at-opt';
      var sw = o.hex ? '<i style="--c:' + o.hex + '"></i>' : (g.id === 'paint' ? '<i style="--c:#0c0c0c"></i>' : '<i class="none"></i>');
      l.innerHTML = '<input type="radio" name="' + g.id + '" value="' + o.id + '"><span>' + sw + '<span>' + o.name + (o.sub ? '<span class="at-opt-sub">' + o.sub + '</span>' : '') + '</span></span>';
      l.querySelector('input').addEventListener('change', function () { state[g.id] = o.id; update(); });
      box.appendChild(l);
    });
    groupsEl.appendChild(fs);
  });

  /* ---- render ---- */
  function paint() {
    if (!src) return; if (pending) return; pending = true;
    requestAnimationFrame(function () {
      pending = false;
      KH.paintCar(canvas, src, { paint: opt('paint', state.paint).hex, metal: opt('metal', state.metal).hex, leather: opt('leather', state.leather).hex });
      if (mv) tint3d();
    });
  }
  function samples() {
    var p = opt('paint', state.paint), m = opt('metal', state.metal), l = opt('leather', state.leather), c = opt('carbon', state.carbon), st = opt('stitch', state.stitch);
    $('#mPaint').style.setProperty('--c', p.hex || '#0d0d0d'); $('#mPaintN').textContent = p.name;
    $('#mMetal').style.setProperty('--c', m.hex); $('#mMetalN').textContent = m.name;
    $('#mLeather').style.setProperty('--c', l.hex); $('#mLeatherN').textContent = l.name;
    var sc = st.id === 'tonal' ? 'rgba(0,0,0,.35)' : st.id === 'contrast-ivory' ? st.hex : m.hex;
    $('#mStitch').style.setProperty('--s', sc);
    $('#mCarbon').style.setProperty('--c', c.hex); $('#mCarbon').classList.toggle('forged', c.id === 'forged'); $('#mCarbonN').textContent = c.name;
  }
  function update(skipHash) {
    G.forEach(function (g) { var i = $('input[name="' + g.id + '"][value="' + state[g.id] + '"]'); if (i) i.checked = true; });
    var code = KH.buildCode(state);
    $('#atCode').textContent = code;
    $('#atList').innerHTML = KH.describeBuild(state).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('');
    $('#atSend').href = 'enquire.html#t-configuration~cfg-' + code;
    if (!skipHash) { try { history.replaceState(null, '', '#cfg-' + code); } catch (e) {} }
    samples(); paint();
  }

  /* ---- actions ---- */
  var status = $('#atStatus');
  function say(t) { status.textContent = t; clearTimeout(say.t); say.t = setTimeout(function () { status.textContent = ''; }, 3500); }
  $('#atPair').addEventListener('click', function () {
    var p = A.pairings[state.paint]; if (!p) return; state.leather = p.leather; state.metal = p.metal; update();
    say('Applied the atelier pairing: ' + opt('leather', p.leather).name + ' leather with ' + opt('metal', p.metal).name.toLowerCase() + '.');
  });
  $('#atReset').addEventListener('click', function () { state = Object.assign({}, A.defaults); update(); say('Build reset.'); });
  $('#atCopy').addEventListener('click', function (e) {
    var url = location.href.split('#')[0] + '#cfg-' + KH.buildCode(state);
    KH.copy(url, e.currentTarget); say('Link to this build: ' + url);
  });
  function renderSaved() {
    var list = KH.store.get('builds', []), box = $('#atSaved'), ul = box.querySelector('ul');
    box.hidden = !list.length; ul.innerHTML = '';
    list.forEach(function (code, i) {
      var li = document.createElement('li');
      li.innerHTML = '<a href="#cfg-' + code + '">' + code + '</a><button type="button" aria-label="Remove ' + code + '">Remove</button>';
      li.querySelector('a').addEventListener('click', function (e) { e.preventDefault(); var s = KH.parseBuild(code); if (s) { state = s; update(); say('Loaded ' + code + '.'); } });
      li.querySelector('button').addEventListener('click', function () { list.splice(i, 1); KH.store.set('builds', list); renderSaved(); });
      ul.appendChild(li);
    });
  }
  $('#atSave').addEventListener('click', function () {
    var code = KH.buildCode(state), list = KH.store.get('builds', []);
    if (list.indexOf(code) < 0) list.unshift(code); list = list.slice(0, 8);
    if (KH.store.set('builds', list)) { say('Saved in this browser. Copy the link to keep it elsewhere.'); renderSaved(); }
    else say('This browser is not allowing saved builds. Copy the link instead.');
  });

  /* ---- start ---- */
  var p = KH.params(); var fromLink = p.build && KH.parseBuild(p.build);
  if (fromLink) state = fromLink;
  update(!fromLink); renderSaved();
  KH.loadPaint().then(function (s) { src = s; $('#atLoading').hidden = true; paint(); })
    .catch(function () { $('#atLoading').textContent = 'The preview could not load. Your choices are still recorded below.'; });

  /* ---- 3D, when a model exists (materials named KH_Paint, KH_Accent, KH_Leather) ---- */
  var MODEL = KH.data.model3d, btn = $('#at3d'), three = $('#atThree'), mv = null, on3d = false;
  function rgb(h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255, 1]; }
  function tint3d() {
    if (!mv || !mv.model) return;
    var map = { KH_Paint: opt('paint', state.paint).hex, KH_Accent: opt('metal', state.metal).hex, KH_Leather: opt('leather', state.leather).hex, KH_Carbon: opt('carbon', state.carbon).hex };
    mv.model.materials.forEach(function (m) { var h = map[m.name]; if (h) m.pbrMetallicRoughness.setBaseColorFactor(rgb(h)); });
  }
  if (MODEL) btn.hidden = false;
  btn.addEventListener('click', function () {
    on3d = !on3d; three.hidden = !on3d; canvas.hidden = on3d; btn.textContent = on3d ? 'Side elevation' : 'View in 3D';
    $('#atView').textContent = on3d ? (KH.paintable3d === false ? '3D · design study finish · drag to rotate' : '3D · drag to rotate') : 'Side elevation · design study palette';
    if (on3d && !mv) {
      var s = document.createElement('script'); s.type = 'module'; s.src = 'vendor/model-viewer.min.js'; document.head.appendChild(s);
      mv = document.createElement('model-viewer'); mv.setAttribute('src', MODEL); mv.setAttribute('alt', 'Interactive 3D model of Project A28');
      mv.setAttribute('camera-controls', ''); mv.setAttribute('touch-action', 'pan-y'); mv.setAttribute('environment-image', 'neutral'); mv.setAttribute('shadow-intensity', '1');
      mv.addEventListener('load', function () {
        /* The current model is an early scan of the concept with its finish baked in, so colours can't be
           applied in 3D yet. Say so plainly; the side elevation shows the chosen colours. */
        KH.paintable3d = mv.model.materials.some(function (m) { return /^KH_/.test(m.name || ''); });
        if (!KH.paintable3d) $('#atView').textContent = '3D · design study finish · drag to rotate';
        tint3d();
      }); three.appendChild(mv);
    }
  });
})();
