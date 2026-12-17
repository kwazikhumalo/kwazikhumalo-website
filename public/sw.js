/* KHUMALO — service worker: makes khumalo.co installable and usable offline.
   Pages: a saved copy less than a day old opens instantly and is refreshed in the background (so the
   app feels instant); older or missing pages come from the network, falling back to the saved copy,
   then to the offline page. The app's tab pages are saved on install.
   Images, fonts, styles and scripts: served from the saved copy and refreshed in the background.
   Never cached: the enquiry and sign-in services, and anything on another domain. */
const VERSION = 'kh-v16';
const PAGES = ['/index.html', '/marque.html', '/esports.html', '/partners.html', '/gallery.html', '/journal.html', '/enquire.html', '/settings.html'];
const SHELL = ['/', '/offline.html', '/css/khumalo.css', '/js/theme.js', '/js/khumalo.js', '/js/newsletter.js', '/js/data.js',
  '/fonts/syncopate-latin-400-normal.woff2', '/fonts/jost-latin-400-normal.woff2', '/fonts/jost-latin-300-normal.woff2', '/assets/brand/khumalo-wordmark.png', '/assets/brand/icon-w-192.png'];

// A response that came through a redirect can't be replayed for a page load, so store a clean copy.
const clean = async (res) => (res.redirected ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers }) : res);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.concat(PAGES).map((u) =>
    fetch(u, { cache: 'reload' }).then((r) => (r.ok ? clean(r).then((x) => c.put(u, x)) : null)).catch(() => {})
  ))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/') || /\.(mp4|webm)$/i.test(url.pathname) || req.headers.has('range')) return;
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    const key = url.pathname === '/' ? '/index.html' : (/\.[a-z0-9]+$/i.test(url.pathname) ? url.pathname : url.pathname + '.html');
    const save = (res) => { if (res.ok) { const copy = res.clone(); clean(copy).then((x) => caches.open(VERSION).then((c) => c.put(key, x))); } return res; };
    e.respondWith(caches.match(key).then((hit) => {
      // pages: always fresh when online (so a new release shows at once); the saved copy only when offline
      // or when the network takes longer than 4 seconds
      const net = fetch(req).then(save);
      if (!hit) return net.catch(() => caches.match('/offline.html'));
      const slow = new Promise((r) => setTimeout(() => r(hit), 4000));
      return Promise.race([net.catch(() => hit), slow]);
    }));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => { if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});

/* ---------- App notifications ---------- */
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  const title = d.title || 'Khumalo';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '', tag: d.tag || 'khumalo', renotify: false,
    icon: '/assets/brand/icon-w-192.png', badge: '/assets/brand/badge-96.png',
    data: { url: d.url || '/' }
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin);
  if (target.origin !== self.location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if ('focus' in c) { c.navigate(target.href).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(target.href);
  }));
});
