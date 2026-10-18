/* KHUMALO — Journal newsletter sign-up (footer form on every page).
   Adds the visitor's email to the Supabase "subscribers" table (see supabase/newsletter.sql).
   Visitors can only add an address; they can never read the list. */
(function () {
  var form = document.getElementById('nlForm');
  if (!form) return;
  var cfg = (window.KH && window.KH.data && window.KH.data.supabase) || {
    url: 'https://tpftiiyswwlfqekqqrmm.supabase.co', key: 'sb_publishable_dm4EmBvYYRWYJE2an-EFJQ_0VBEkFte'
  };
  var email = form.querySelector('#nlEmail'), consent = form.querySelector('#nlConsent'),
      trap = form.querySelector('#nlCompany'), btn = form.querySelector('button'),
      msg = document.getElementById('nlMsg'), opened = Date.now();
  var RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function say(text, bad) { msg.hidden = false; msg.textContent = text; msg.style.color = bad ? '#d98a7a' : '#A29F97'; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = (email.value || '').trim();
    if (!RE.test(v)) { email.setAttribute('aria-invalid', 'true'); say('Please enter a valid email address.', true); email.focus(); return; }
    email.removeAttribute('aria-invalid');
    if (!consent.checked) { say('Please tick the box so we may email you.', true); consent.focus(); return; }
    if (trap.value || Date.now() - opened < 2000) { say('Thank you. You are on the list for the Khumalo Journal.'); form.reset(); return; }
    /* Throttle: one attempt every 20 seconds and at most 3 per visit. */
    var since = Date.now() - (form._last || 0); form._tries = (form._tries || 0) + 1;
    if (since < 20000 || form._tries > 3) { say('Please wait a moment before trying again.', true); return; }
    form._last = Date.now();
    btn.disabled = true; say('Adding you…');
    fetch(cfg.url + '/rest/v1/subscribers', {
      method: 'POST',
      headers: { apikey: cfg.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ email: v.toLowerCase(), consent: true, source: location.pathname.slice(0, 80) || '/' })
    }).then(function (r) {
      if (r.ok || r.status === 409) { say('Thank you. You are on the list for the Khumalo Journal.'); form.reset(); }
      else throw new Error(r.status);
    }).catch(function () {
      say('We couldn’t add you just now. Nothing was saved. Please try again later, or email khumaloautomobiles@outlook.com.', true);
    }).then(function () { btn.disabled = false; });
  });
})();
