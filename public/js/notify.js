/* KHUMALO — app notifications (Web Push).
   Visitors choose what they want to hear about; nothing is sent without their permission.
   On iPhone and iPad, notifications only work in the installed app (iOS 16.4 or later). */
(function () {
  'use strict';
  var KH = window.KH;
  var KEY = KH.data && KH.data.vapidPublicKey;
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var supported = !!(KEY && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
  var store = { get: function () { try { return JSON.parse(localStorage.getItem('kh.notify') || 'null'); } catch (e) { return null; } },
                set: function (v) { try { if (v) localStorage.setItem('kh.notify', JSON.stringify(v)); else localStorage.removeItem('kh.notify'); } catch (e) {} } };

  function keyBytes(b64) {
    var pad = '='.repeat((4 - b64.length % 4) % 4), s = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out;
  }
  function api(body) {
    return fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); });
  }
  function registration() { return navigator.serviceWorker.getRegistration('/').then(function (r) { return r || navigator.serviceWorker.register('/sw.js'); }).then(function () { return navigator.serviceWorker.ready; }); }
  function current() { return supported ? registration().then(function (reg) { return reg.pushManager.getSubscription(); }).catch(function () { return null; }) : Promise.resolve(null); }

  /* Turn notifications on for the given topics (asks the phone for permission the first time). */
  function subscribe(topics, accessToken) {
    if (!supported) return Promise.reject(new Error('unsupported'));
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') throw new Error('denied');
      return registration();
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) }); });
    }).then(function (sub) {
      return api({ action: 'subscribe', subscription: sub.toJSON(), topics: topics, accessToken: accessToken || undefined }).then(function (j) {
        if (!j.ok) throw new Error(j.error || 'failed');
        store.set({ topics: j.topics }); return j.topics;
      });
    });
  }
  function unsubscribe() {
    return current().then(function (sub) {
      if (!sub) { store.set(null); return; }
      var ep = sub.endpoint;
      return sub.unsubscribe().then(function () { return api({ action: 'unsubscribe', endpoint: ep }); }).then(function () { store.set(null); });
    });
  }
  function why(e) {
    var m = (e && e.message) || '';
    if (m === 'denied') return 'Notifications are blocked for Khumalo. Turn them on in your phone’s settings, then try again.';
    if (m === 'not_configured') return 'Notifications are being set up. Please try again soon.';
    if (m === 'sign_in_required') return 'Please sign in again to get updates about your commission.';
    return 'That didn’t work. Please try again in a moment.';
  }
  KH.notify = { supported: supported, ios: ios, standalone: standalone, subscribe: subscribe, unsubscribe: unsubscribe, current: current, saved: store.get, why: why };

  /* ---------- App page: choose topics and turn notifications on or off ---------- */
  var box = document.getElementById('notifyBox');
  if (box) {
    var msg = document.getElementById('notifyMsg'), on = document.getElementById('notifyOn'), off = document.getElementById('notifyOff'), state = document.getElementById('notifyState');
    var boxes = KH.$$('input[name=notifyTopic]', box);
    var say = function (t) { msg.textContent = t; };
    var render = function (sub) {
      var saved = store.get();
      if (sub && saved && saved.topics) boxes.forEach(function (b) { b.checked = saved.topics.indexOf(b.value) >= 0; });
      state.textContent = sub ? 'Notifications are on for this device.' : 'Notifications are off for this device.';
      on.textContent = sub ? 'Save my choices' : 'Turn on notifications';
      off.hidden = !sub;
    };
    if (!supported) {
      box.querySelector('.notify-controls').hidden = true;
      say(ios && !standalone ? 'On iPhone and iPad, install the Khumalo app first (see the steps above), open it from your home screen, then come back to this page.' : 'This browser can’t show notifications. Try the Khumalo app in Chrome, Edge, Samsung Internet, or Safari on iOS 16.4 or later.');
    } else {
      current().then(render);
      on.addEventListener('click', function () {
        var topics = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
        if (!topics.length) { say('Choose at least one kind of update.'); return; }
        on.disabled = true; say('One moment…');
        subscribe(topics).then(function () { say('Done. We’ll only send what you chose, and never more than a few a month.'); return current().then(render); })
          .catch(function (e) { say(why(e)); }).then(function () { on.disabled = false; });
      });
      off.addEventListener('click', function () {
        off.disabled = true;
        unsubscribe().then(function () { say('Notifications are off. You can turn them on again any time.'); return current().then(render); }).then(function () { off.disabled = false; });
      });
    }
  }

  /* ---------- Portal: commission updates for clients, and the staff send form ---------- */
  document.addEventListener('kh:portal', function (ev) {
    var d = ev.detail || {};
    var card = document.getElementById('pNotify'), staff = document.getElementById('pSend');
    if (card) {
      card.hidden = false;
      var btn = document.getElementById('pNotifyBtn'), m = document.getElementById('pNotifyMsg');
      if (!supported) { btn.hidden = true; m.textContent = ios && !standalone ? 'Install the Khumalo app and sign in there to get a notification when we post an update.' : 'This browser can’t show notifications.'; }
      else {
        current().then(function (sub) { var s = store.get(); if (sub && s && s.topics && s.topics.indexOf('commission') >= 0) { btn.textContent = 'Notifications are on'; btn.disabled = true; } });
        btn.addEventListener('click', function () {
          var s = store.get(), topics = ((s && s.topics) || []).filter(function (t) { return t !== 'commission'; }).concat(['commission']);
          btn.disabled = true; m.textContent = 'One moment…';
          subscribe(topics, d.token).then(function () { btn.textContent = 'Notifications are on'; m.textContent = 'We’ll notify you on this device whenever we post an update on your commission.'; })
            .catch(function (e) { btn.disabled = false; m.textContent = why(e); });
        });
      }
    }
    if (staff && d.staff) {
      staff.hidden = false;
      var f = document.getElementById('sendForm'), out = document.getElementById('sendMsg');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var el = f.elements, body = { action: 'send', accessToken: d.token, title: el.ntitle.value.trim(), body: el.nmessage.value.trim(), url: el.nlink.value.trim() || '/', topic: el.naudience.value };
        if (!body.title || !body.body) { out.textContent = 'Add a title and a message.'; return; }
        var b = f.querySelector('button'); b.disabled = true; out.textContent = 'Sending…';
        api(body).then(function (j) {
          out.textContent = j.ok ? 'Sent to ' + j.sent + ' of ' + j.audience + ' devices.' + (j.removed ? ' ' + j.removed + ' expired subscriptions removed.' : '') : (j.error === 'daily_limit' ? 'Daily sending limit reached. Try again tomorrow.' : 'Not sent: ' + (j.error || 'error'));
          if (j.ok) f.reset();
        }).catch(function () { out.textContent = 'Not sent. Check your connection.'; }).then(function () { b.disabled = false; });
      });
    }
  });
})();
