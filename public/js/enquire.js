/* KHUMALO — private enquiry form.
   Posts JSON to /api/enquiry. Only a confirmed server response is shown as "delivered";
   anything else tells the visitor plainly and gives them the message to email. */
(function () {
  'use strict';
  var KH = window.KH, $ = KH.$, $$ = KH.$$;
  var form = $('#enqForm'); if (!form) return;
  var started = Date.now(), p = KH.params(), build = p.build && KH.parseBuild && KH.parseBuild(p.build) ? p.build.toUpperCase() : null;
  var TYPES = { commission: 'Project A28', configuration: 'Atelier build', viewing: 'Private presentation', sourcing: 'Vehicle sourcing', restoration: 'Restoration', general: 'General' };

  /* preselect the type from the link (#t-sourcing, ?type=viewing) */
  if (p.type && TYPES[p.type]) { var r = $('input[name="type"][value="' + p.type + '"]'); if (r) r.checked = true; }
  if (build && !(p.type && TYPES[p.type])) $('input[name="type"][value="configuration"]').checked = true;

  function type() { return $('input[name="type"]:checked').value; }
  function sync() {
    var t = type();
    $('#acqFields').hidden = t !== 'sourcing';
    $('#buildCard').hidden = !(t === 'configuration' && build);
    $('#buildNone').hidden = !(t === 'configuration' && !build);
  }
  $$('input[name="type"]').forEach(function (i) { i.addEventListener('change', sync); });
  if (build) {
    $('#buildCode').textContent = build;
    $('#buildList').innerHTML = KH.describeBuild(KH.parseBuild(build)).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('');
    $('#buildEdit').href = 'atelier.html#cfg-' + build;
  }
  window.addEventListener('hashchange', function () {
    var q = KH.params(); if (q.type && TYPES[q.type]) { var x = $('input[name="type"][value="' + q.type + '"]'); if (x) { x.checked = true; sync(); } }
    $('#resOk').hidden = true; $('#resFail').hidden = true; form.hidden = false;
  });
  if (p.car) { var m = $('#fMsg'); m.value = 'I would like to know more about listing ' + p.car + '.'; }
  sync();

  /* ---- validation ---- */
  function err(id, on, field) { $(id).hidden = !on; if (field) field.setAttribute('aria-invalid', on ? 'true' : 'false'); return on; }
  function validate() {
    var bad = [];
    var n = $('#fName'), e = $('#fEmail'), c = $('#fConsent'), car = $('#fCar');
    if (err('#eName', !n.value.trim(), n)) bad.push(n);
    if (err('#eEmail', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.value.trim()), e)) bad.push(e);
    if (err('#eCar', type() === 'sourcing' && !car.value.trim(), car)) bad.push(car);
    if (err('#eConsent', !c.checked, c)) bad.push(c);
    if (bad.length) bad[0].focus();
    return !bad.length;
  }

  function payload() {
    var d = {}; $$('input,select,textarea', form).forEach(function (el) {
      if (!el.name || (el.type === 'radio' && !el.checked)) return;
      d[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim();
    });
    if (type() !== 'sourcing') ['vehicle', 'years', 'specification', 'budget', 'timeline'].forEach(function (k) { delete d[k]; });
    if (type() === 'configuration' && build) { d.build = build; d.buildSummary = KH.describeBuild(KH.parseBuild(build)).map(function (r) { return r[0] + ': ' + r[1]; }).join('; '); }
    if (p.car) d.listing = p.car;
    d.elapsed = Math.round((Date.now() - started) / 1000); d.page = location.pathname;
    return d;
  }
  function asText(d) {
    var lines = ['Enquiry: ' + (TYPES[d.type] || d.type), 'Name: ' + d.name, 'Email: ' + d.email];
    if (d.phone) lines.push('Phone: ' + d.phone); if (d.country) lines.push('Country: ' + d.country);
    if (d.build) lines.push('Atelier build: ' + d.build, d.buildSummary);
    ['vehicle', 'years', 'specification', 'budget', 'timeline'].forEach(function (k) { if (d[k]) lines.push(k.charAt(0).toUpperCase() + k.slice(1) + ': ' + d[k]); });
    if (d.message) lines.push('', d.message);
    return lines.join('\n');
  }

  var send = $('#fSend'), status = $('#fStatus');
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (!validate()) return;
    var d = payload(); send.disabled = true; status.textContent = 'Sending…';
    var ctrl = 'AbortController' in window ? new AbortController() : null, timer;
    proof().then(function (pow) {
      if (pow) d.pow = pow;
      timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      return fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d), signal: ctrl && ctrl.signal });
    })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) { clearTimeout(timer); if (res.ok && res.j && res.j.delivered) done(res.j.ref); else fail(d); })
      .catch(function () { clearTimeout(timer); fail(d); });
  });
  /* Invisible CAPTCHA: fetch a small puzzle from our server and solve it in the browser
     (SHA-256 proof of work, usually well under a second). Nothing is shown to the visitor,
     and nothing is sent to anyone but Khumalo. */
  function proof() {
    if (!window.crypto || !crypto.subtle || !window.TextEncoder) return Promise.resolve(null);
    return fetch('/api/challenge', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      if (!c || !c.challenge) return null;
      var enc = new TextEncoder(), n = 0;
      var hex = function (buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); };
      var step = function () {
        var batch = [];
        for (var i = 0; i < 400 && n <= c.maxnumber; i++, n++) batch.push(n);
        return Promise.all(batch.map(function (k) { return crypto.subtle.digest('SHA-256', enc.encode(c.salt + k)).then(function (h) { return hex(h) === c.challenge ? k : -1; }); }))
          .then(function (res) {
            for (var j = 0; j < res.length; j++) if (res[j] >= 0) return { salt: c.salt, number: res[j], challenge: c.challenge, signature: c.signature };
            return n > c.maxnumber ? null : step();
          });
      };
      return step();
    }).catch(function () { return null; });
  }
  function done(ref) {
    form.hidden = true; $('#resRef').textContent = ref || '—'; var ok = $('#resOk'); ok.hidden = false; ok.focus();
    try { location.assign('thanks.html' + (ref ? '#ref-' + encodeURIComponent(ref) : '')); } catch (e) {}
  }
  function fail(d) {
    send.disabled = false; status.textContent = '';
    var text = asText(d); $('#resText').textContent = text;
    $('#resMail').href = 'mailto:khumaloautomobiles@outlook.com?subject=' + encodeURIComponent('Khumalo enquiry: ' + (TYPES[d.type] || 'General')) + '&body=' + encodeURIComponent(text);
    form.hidden = true; var f = $('#resFail'); f.hidden = false; f.focus();
  }
  $('#resCopy').addEventListener('click', function (e) { KH.copy($('#resText').textContent, e.currentTarget, $('#resText')); });
  $('#resBack').addEventListener('click', function () { $('#resFail').hidden = true; form.hidden = false; send.focus(); });
})();
