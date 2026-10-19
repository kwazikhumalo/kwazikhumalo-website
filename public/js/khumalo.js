/* KHUMALO — shared behaviour for every page. No dependencies. */
(function () {
  'use strict';
  var KH = window.KH = window.KH || {};
  var reduce = KH.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = KH.$ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = KH.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Safe per-device storage (can be unavailable in private windows). */
  KH.store = {
    get: function (k, d) { try { var v = localStorage.getItem('kh.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('kh.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  /* Copy text, falling back to selecting it. */
  KH.copy = function (text, btn, el) {
    var done = function (t) { if (!btn) return; var o = btn.dataset.label || btn.textContent; btn.dataset.label = o; btn.textContent = t; setTimeout(function () { btn.textContent = o; }, 1600); };
    var select = function () { if (el) { var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } done('Selected'); };
    try { navigator.clipboard.writeText(text).then(function () { done('Copied'); }, select); } catch (e) { select(); }
  };

  /* Hash parameters: "#t-sourcing", "#cfg-KHA28-XXXX" (works on any host). Query string also read. */
  KH.params = function () {
    var out = {};
    try { new URLSearchParams(location.search).forEach(function (v, k) { out[k] = v; }); } catch (e) {}
    var h = (location.hash || '').slice(1);
    h.split('~').forEach(function (part) {
      var m = part.match(/^(t|cfg|car)-(.+)$/);
      if (m) out[{ t: 'type', cfg: 'build', car: 'car' }[m[1]]] = m[2];
    });
    return out;
  };

  /* ---------- Header ---------- */
  var hdr = $('.hdr');
  if (hdr) {
    var solidAt = function () { var hero = $('.film, .p-hero'); return hero ? Math.max(60, hero.offsetHeight - 140) : 10; };
    var onScroll = function () { hdr.classList.toggle('solid', window.scrollY > solidAt()); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* ---------- Menu ---------- */
  var menu = $('#menu'), openBtn = $('#menuOpen'), closeBtn = $('#menuClose');
  if (menu && openBtn) {
    var lastFocus = null;
    var figs = $$('.menu-figure img', menu);
    var show = function (key) { figs.forEach(function (i) { i.classList.toggle('on', i.dataset.key === key); }); };
    var open = function () {
      lastFocus = document.activeElement; menu.classList.add('open'); menu.removeAttribute('inert'); menu.setAttribute('aria-hidden', 'false');
      openBtn.setAttribute('aria-expanded', 'true'); document.body.classList.add('locked');
      setTimeout(function () { var a = $('.menu-list a', menu); if (a) a.focus(); }, 60);
    };
    var close = function () {
      menu.classList.remove('open'); menu.setAttribute('inert', ''); menu.setAttribute('aria-hidden', 'true');
      openBtn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('locked');
      if (lastFocus) lastFocus.focus();
    };
    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (!menu.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        var f = $$('a,button', menu).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    $$('.menu-list a', menu).forEach(function (a) {
      a.addEventListener('mouseenter', function () { show(a.dataset.key); });
      a.addEventListener('focus', function () { show(a.dataset.key); });
    });
    menu.setAttribute('inert', '');
  }

  /* ---------- Reveal on scroll: only things below the fold start hidden ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('pre'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.rv').forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.92) { el.classList.add('pre'); io.observe(el); }
    });
    var fo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('pre'); fo.unobserve(e.target); } });
    }, { threshold: 0.35 });
    $$('.focus').forEach(function (el) { el.classList.add('pre'); fo.observe(el); });
  }

  /* ---------- Lightbox (shared) ---------- */
  var lb = $('#lightbox');
  KH.lightbox = function (src, alt, cap) {
    if (!lb || !lb.showModal) return;
    $('#lbImg', lb).src = src; $('#lbImg', lb).alt = alt || ''; $('#lbCap', lb).textContent = cap || '';
    lb.showModal();
  };
  if (lb) {
    $('#lbClose', lb).addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  }

  /* ---------- Rails (drag, arrows, lightbox) ---------- */
  $$('[data-rail]').forEach(function (rail) {
    var id = rail.id, prev = $('[data-rail-prev="' + id + '"]'), next = $('[data-rail-next="' + id + '"]');
    var step = function () { var f = rail.querySelector('figure'); return f ? f.getBoundingClientRect().width + 16 : 400; };
    if (prev) prev.addEventListener('click', function () { rail.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); });
    if (next) next.addEventListener('click', function () { rail.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); });
    var down = false, sx = 0, sl = 0, moved = false;
    rail.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; });
    window.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; rail.classList.add('drag'); } rail.scrollLeft = sl - dx; });
    window.addEventListener('pointerup', function () { if (!down) return; down = false; rail.classList.remove('drag'); });
    $$('.shot', rail).forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (moved) { e.preventDefault(); moved = false; return; }
        var im = b.querySelector('img'), cap = b.closest('figure').querySelector('figcaption .label');
        KH.lightbox(b.dataset.full || im.currentSrc || im.src, im.alt, cap ? cap.textContent : '');
      });
    });
  });

  /* ---------- Concierge (guided routing, not an AI) ---------- */
  var cBtn = $('#conciergeBtn'), cPanel = $('#concierge');
  if (cBtn && cPanel) {
    var routes = {
      commission: { t: 'Commission a Khumalo', p: 'Project A28 is planned for very small numbers. Begin with a private conversation and the team will take you through the car, the atelier and the timeline.', a: [['Discover A28', 'a28.html'], ['Begin a commission enquiry', 'enquire.html#t-commission']] },
      configure: { t: 'Design your car', p: 'The atelier lets you explore paint, accent metals, carbon and leather on Project A28, then send the build to us.', a: [['Open the atelier', 'atelier.html']] },
      source: { t: 'Find a specific car', p: 'Tell us the car you want and we will find it for you, in South Africa or abroad, check it and handle the purchase, transport and paperwork. Tell us what you are looking for.', a: [['How it works', 'sourcing.html'], ['Request a search', 'enquire.html#t-sourcing']] },
      viewing: { t: 'Arrange a private presentation', p: 'Presentations of the Project A28 concept are held privately, by appointment.', a: [['Request a presentation', 'enquire.html#t-viewing']] },
      restore: { t: 'Restore or enhance my car', p: 'We restore and enhance clients’ existing cars. Work is quoted and agreed before it starts.', a: [['Client services', 'client-services.html'], ['Enquire about restoration', 'enquire.html#t-restoration']] },
      esports: { t: 'Khumalo eSports', p: 'Our sim-racing team, built to open motorsport to drivers on talent rather than budget.', a: [['Visit Khumalo eSports', 'esports.html']] },
      other: { t: 'Something else', p: 'Write to us and the right person will reply.', a: [['Send a message', 'enquire.html#t-general']] }
    };
    var opts = $('.cg-opts', cPanel), ans = $('.cg-answer', cPanel);
    var setOpen = function (o) { cPanel.hidden = !o; cBtn.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) { var f = cPanel.querySelector('button'); if (f) f.focus(); } };
    cBtn.addEventListener('click', function () { setOpen(cPanel.hidden); });
    /* on phones, keep the button out of the way until the visitor starts scrolling */
    var tuck = function () { cBtn.classList.toggle('tucked', window.innerWidth <= 700 && window.scrollY < 260 && cPanel.hidden); };
    window.addEventListener('scroll', tuck, { passive: true }); window.addEventListener('resize', tuck); tuck();
    $('#cgClose').addEventListener('click', function () { setOpen(false); cBtn.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !cPanel.hidden) { setOpen(false); cBtn.focus(); } });
    $$('button[data-route]', opts).forEach(function (b) {
      b.addEventListener('click', function () {
        var r = routes[b.dataset.route];
        ans.innerHTML = '';
        var h = document.createElement('h3'); h.className = 'd-3'; h.textContent = r.t;
        var p = document.createElement('p'); p.textContent = r.p;
        var row = document.createElement('div'); row.className = 'cta-row';
        r.a.forEach(function (x, i) { var a = document.createElement('a'); a.className = i ? 'btn ghost' : 'btn'; a.href = x[1]; a.textContent = x[0]; row.appendChild(a); });
        var back = document.createElement('button'); back.className = 'cg-back'; back.type = 'button'; back.textContent = '← Other options';
        back.addEventListener('click', function () { ans.hidden = true; opts.hidden = false; opts.querySelector('button').focus(); });
        ans.append(back, h, p, row); opts.hidden = true; ans.hidden = false; back.focus();
      });
    });
  }

  /* ---------- Copy buttons ---------- */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () { var el = document.getElementById(b.dataset.copy); KH.copy(el.textContent.trim(), b, el); });
  });

  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
})();

/* ---------- Drawing-office extras: progress, back to top, dark mode ---------- */
(function () {
  'use strict';
  var KH = window.KH, bar = document.getElementById('progressBar'), top = document.getElementById('toTop'), mcta = document.getElementById('mcta');
  var raf = 0;
  var onScroll = function () {
    raf = 0;
    var h = document.documentElement.scrollHeight - window.innerHeight, y = window.scrollY;
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    if (top) top.hidden = y < window.innerHeight * 1.2;
    if (mcta) mcta.classList.toggle('tucked', window.innerWidth <= 700 && y < 260);
  };
  window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
  window.addEventListener('resize', onScroll); onScroll();
  if (top) top.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: KH.reduce ? 'auto' : 'smooth' });
    var m = document.getElementById('main'); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); }
  });
  var btn = document.getElementById('themeBtn'), root = document.documentElement;
  if (btn) {
    var sync = function () { var dark = root.getAttribute('data-theme') === 'dark'; btn.setAttribute('aria-pressed', dark ? 'true' : 'false'); btn.setAttribute('aria-label', dark ? 'Dark mode on' : 'Dark mode'); };
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next); try { localStorage.setItem('kh.theme', next); } catch (e) {}
      sync();
    });
    sync();
  }
  var yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();
})();

/* ---------- Installable app: service worker and install prompt ---------- */
(function () {
  'use strict';
  var KH = window.KH;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); KH.installPrompt = e;
    document.dispatchEvent(new CustomEvent('kh:installable', { detail: e }));
  });
  if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
    document.documentElement.classList.add('is-app');
  }
})();

/* ---------- Installed app: bottom tab bar ---------- */
(function () {
  'use strict';
  var bar = document.getElementById('tabbar'), more = document.getElementById('tabMore'), open = document.getElementById('menuOpen');
  if (!bar) return;
  if (more && open) more.addEventListener('click', function () { open.click(); });
  /* tuck it away while reading down a long page, bring it back on the way up (like iOS) */
  var last = window.scrollY, ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking || !document.documentElement.classList.contains('is-app')) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY, nearEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
      bar.classList.toggle('away', y > last + 6 && y > 200 && !nearEnd);
      if (y < last - 6 || nearEnd) bar.classList.remove('away');
      last = y; ticking = false;
    });
  }, { passive: true });
})();

/* ---------- Installed app: welcome screen ---------- */
(function () {
  'use strict';
  var root = document.documentElement, s = document.getElementById('splash');
  if (!s || !root.classList.contains('app-launch')) return;
  var finish = function () { s.classList.add('done'); root.classList.remove('app-launch'); };
  s.addEventListener('animationend', function (e) { if (e.target === s) finish(); });
  s.addEventListener('click', finish);           /* a tap skips it */
  setTimeout(finish, 4500);                      /* safety net */
})();
