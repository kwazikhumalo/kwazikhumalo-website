/* KHUMALO — client accounts (Supabase). Shared by the sign-in page and the portal.
   Accounts are by invitation only: there is no public sign-up. Sign-in is by an emailed link,
   so there are no passwords to store or reset. Everything is rendered with textContent. */
(function () {
  'use strict';
  var KH = window.KH, cfg = (KH.data && KH.data.supabase) || {};
  var ready = !!(cfg.url && cfg.key), clientP = null;

  function client() {
    if (!ready) return Promise.resolve(null);
    if (clientP) return clientP;
    clientP = new Promise(function (res) {
      function make() { res(window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'kh.session' } })); }
      if (window.supabase) return make();
      var s = document.createElement('script'); s.src = 'vendor/supabase.js'; s.onload = make; s.onerror = function () { res(null); };
      document.head.appendChild(s);
    });
    return clientP;
  }
  function session() {
    return client().then(function (sb) { return sb ? sb.auth.getSession().then(function (r) { return { sb: sb, user: r.data.session && r.data.session.user, token: r.data.session && r.data.session.access_token }; }) : { sb: null, user: null }; });
  }
  /* "portal" on hosts with clean URLs, "portal.html" when served as plain files */
  function pageUrl(name) { return new URL(/\.html$/.test(location.pathname) ? name + '.html' : name, location.href).href; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function date(s) { try { return new Date(s).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }

  KH.account = { ready: ready, client: client, session: session, pageUrl: pageUrl };

  /* ---------- sign-in page ---------- */
  var form = document.getElementById('signinForm');
  if (form) {
    var off = document.getElementById('signinOff'), status = document.getElementById('signinStatus'), sent = document.getElementById('signinSent');
    if (!ready) { form.hidden = true; off.hidden = false; }
    else session().then(function (s) { if (s.user) location.replace(pageUrl('portal')); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('sEmail'), err = document.getElementById('sEmailErr'), email = input.value.trim();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      err.hidden = ok; input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok) { input.focus(); return; }
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true; status.textContent = 'Sending…';
      client().then(function (sb) {
        if (!sb) throw { message: 'unavailable' };
        return sb.auth.signInWithOtp({ email: email, options: { shouldCreateUser: false, emailRedirectTo: pageUrl('portal') } });
      }).then(function (r) {
        var e2 = r && r.error;
        if (e2 && (e2.status === 429 || /rate|seconds/i.test(e2.message || ''))) { status.textContent = 'Too many requests. Please wait a minute and try again.'; btn.disabled = false; return; }
        /* Same message whether or not the address has an account, so the form can't be used to find clients. */
        form.hidden = true; sent.hidden = false; document.getElementById('sentTo').textContent = email; status.textContent = '';
        /* Throttle: no new link for 60 seconds. */
        setTimeout(function () { btn.disabled = false; }, 60000);
        sent.querySelector('h2').focus();
      }).catch(function () { status.textContent = 'Sign-in is not available right now. Please try again later.'; btn.disabled = false; });
    });
  }

  /* ---------- portal ---------- */
  var portal = document.getElementById('portalApp');
  if (portal) {
    var show = function (id) { ['pLoading', 'pOff', 'pOut', 'pIn'].forEach(function (x) { document.getElementById(x).hidden = x !== id; }); };
    if (!ready) { show('pOff'); return; }
    session().then(function (s) {
      if (!s.sb) { show('pOff'); return; }
      if (!s.user) { show('pOut'); return; }
      var sb = s.sb, user = s.user;
      if (/access_token|type=/.test(location.hash)) history.replaceState(null, '', location.pathname);
      document.getElementById('pSignOut').addEventListener('click', function () { sb.auth.signOut().then(function () { location.replace(pageUrl('signin')); }); });
      Promise.all([
        sb.from('profiles').select('full_name,is_staff').eq('id', user.id).maybeSingle(),
        sb.from('commissions').select('id,title,stage,build_code,created_at,commission_updates(id,stage,body,created_at)').eq('client_id', user.id).order('created_at', { ascending: false })
      ]).then(function (r) {
        var prof = r[0].data || {}, comms = r[1].data || [];
        document.getElementById('pName').textContent = prof.full_name || user.email;
        renderComms(comms); show('pIn');
        document.dispatchEvent(new CustomEvent('kh:portal', { detail: { token: s.token, staff: !!prof.is_staff } }));
      }).catch(function () { show('pOut'); });
    });
  }
  function renderComms(comms) {
    var box = document.getElementById('pComms'), empty = document.getElementById('pCommsNone');
    box.innerHTML = ''; empty.hidden = !!comms.length;
    comms.forEach(function (c) {
      var art = el('article', 'acc-comm');
      var head = el('div', 'acc-comm-head'); head.appendChild(el('h3', 'd-3', c.title)); head.appendChild(el('span', 'chip', c.stage));
      art.appendChild(head);
      var ups = (c.commission_updates || []).slice().sort(function (x, y) { return x.created_at < y.created_at ? 1 : -1; });
      if (!ups.length) art.appendChild(el('p', 'copy', 'Updates from the atelier will appear here.'));
      else {
        var ol = el('ol', 'acc-updates');
        ups.forEach(function (u) {
          var li = el('li'); li.appendChild(el('p', 'label', date(u.created_at) + (u.stage ? ' · ' + u.stage : ''))); li.appendChild(el('p', null, u.body)); ol.appendChild(li);
        });
        art.appendChild(ol);
      }
      box.appendChild(art);
    });
  }
})();
