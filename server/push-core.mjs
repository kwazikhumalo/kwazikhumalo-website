// KHUMALO — notifications for the Khumalo app (Web Push).
// Subscriptions are stored in Supabase (table push_subscriptions, see supabase/push.sql) using the
// project's secret key, which lives only in the hosting environment, never in the website.
//
// Environment variables (set in Netlify → Site configuration → Environment variables):
//   VAPID_PUBLIC_KEY      the app's public push key (also in public/js/data.js)
//   VAPID_PRIVATE_KEY     the matching private key (secret)
//   SUPABASE_SERVICE_ROLE_KEY  Supabase secret key (secret), used to store and read subscriptions
//   PUSH_WEBHOOK_SECRET   shared secret for the Supabase database webhook (commission updates)
//   SUPABASE_URL          optional, defaults to the Khumalo project
import webpush from 'web-push';
import { timingSafeEqual } from 'node:crypto';
import { allow, originAllowed } from './guard.mjs';
import { resilient } from './http.mjs';

const DEFAULT_URL = 'https://tpftiiyswwlfqekqqrmm.supabase.co';
const TOPICS = ['news', 'intl', 'local', 'motorsport', 'commission'];
const PUBLIC_TOPICS = ['news', 'intl', 'local', 'motorsport'];
/** Older app versions sent 'events' for all events. */
const normTopics = (list) => [...new Set(list.flatMap((t) => (t === 'events' ? ['intl', 'local'] : [t])).filter((t) => TOPICS.includes(t)))];
const PUSH_HOSTS = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)android\.googleapis\.com$/];

const sbUrl = (env) => (env.SUPABASE_URL || DEFAULT_URL).replace(/\/$/, '');
const sbHeaders = (env, extra = {}) => {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const h = { apikey: key, 'Content-Type': 'application/json', ...extra };
  if (/^eyJ/.test(key || '')) h.Authorization = 'Bearer ' + key; // legacy JWT-style keys
  return h;
};
const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, n);

/** Compare secrets in constant time, so response timing reveals nothing about the secret. */
function sameSecret(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); }

/** The visitor's push subscription must point at a real browser push service (prevents misuse). */
export function validSubscription(s) {
  if (!s || typeof s !== 'object' || typeof s.endpoint !== 'string' || s.endpoint.length > 1000) return false;
  let u; try { u = new URL(s.endpoint); } catch { return false; }
  if (u.protocol !== 'https:' || !PUSH_HOSTS.some((re) => re.test(u.hostname))) return false;
  const k = s.keys || {};
  return typeof k.p256dh === 'string' && typeof k.auth === 'string' && k.p256dh.length < 200 && k.auth.length < 100;
}

/** Who is signed in (from a Supabase access token), and are they Khumalo staff? */
export async function whoIs(token, env, fetchImpl = fetch) {
  if (!token || typeof token !== 'string' || token.length > 4000) return null;
  const r = await fetchImpl(sbUrl(env) + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + token } });
  if (!r.ok) return null;
  const u = await r.json();
  if (!u || !u.id) return null;
  const p = await fetchImpl(sbUrl(env) + `/rest/v1/profiles?id=eq.${encodeURIComponent(u.id)}&select=is_staff`, { headers: sbHeaders(env) });
  const rows = p.ok ? await p.json() : [];
  return { id: u.id, staff: !!(rows[0] && rows[0].is_staff) };
}

/** Devices to notify: a client's devices (commission updates), or everyone subscribed to any of the given topics. */
export async function audience(env, { topics = [], clientId }, fetchImpl = fetch) {
  let q = '/rest/v1/push_subscriptions?select=endpoint,p256dh,auth&limit=5000';
  if (clientId) q += `&client_id=eq.${encodeURIComponent(clientId)}&topics=cs.%7Bcommission%7D`;
  else {
    const t = topics.filter((x) => PUBLIC_TOPICS.includes(x));
    if (!t.length) return [];
    q += t.length === 1 ? `&topics=cs.%7B${t[0]}%7D` : `&topics=ov.%7B${t.join(',')}%7D`;
  }
  const r = await fetchImpl(sbUrl(env) + q, { headers: sbHeaders(env) });
  return r.ok ? r.json() : [];
}

export async function deliver(env, subs, payload, fetchImpl = fetch, sendImpl = (s, d, o) => webpush.sendNotification(s, d, o, { timeout: 8000 })) {
  webpush.setVapidDetails(env.VAPID_SUBJECT || 'mailto:khumaloautomobiles@outlook.com', env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  let sent = 0, removed = 0, failed = 0;
  const data = JSON.stringify(payload);
  const one = async (s) => {
    try { await sendImpl({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, data, { TTL: 86400, urgency: 'normal', timeout: 8000 }); sent++; }
    catch (e) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) { // subscription expired: forget it
        removed++;
        await fetchImpl(sbUrl(env) + `/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'DELETE', headers: sbHeaders(env) }).catch(() => {});
      } else failed++;
    }
  };
  // Backpressure: at most 25 deliveries in flight at once, however many devices are subscribed.
  for (let i = 0; i < subs.length; i += 25) await Promise.all(subs.slice(i, i + 25).map(one));
  return { sent, removed, failed };
}

/** Handle one /api/push request. Returns { status, body }. */
export async function handlePush(input, { env = process.env, ip = 'unknown', origin = '', webhookSecret = '', fetchImpl = fetch, sendImpl = (s, d, o) => webpush.sendNotification(s, d, o, { timeout: 8000 }) } = {}) {
  fetchImpl = resilient(fetchImpl);
  if (!env.SUPABASE_SERVICE_ROLE_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_PUBLIC_KEY) return { status: 503, body: { ok: false, error: 'not_configured' } };
  const fromWebhook = !!(env.PUSH_WEBHOOK_SECRET && webhookSecret && sameSecret(webhookSecret, env.PUSH_WEBHOOK_SECRET));
  if (!fromWebhook && !originAllowed(origin, env)) return { status: 403, body: { ok: false, error: 'forbidden' } };
  if (!input || typeof input !== 'object') return { status: 400, body: { ok: false, error: 'invalid_body' } };

  // ---- Supabase database webhook: a new commission update was posted → tell that client ----
  if (fromWebhook) {
    const rec = input.record || {};
    if (input.table !== 'commission_updates' || input.type !== 'INSERT' || !rec.commission_id) return { status: 200, body: { ok: true, skipped: true } };
    const c = await fetchImpl(sbUrl(env) + `/rest/v1/commissions?id=eq.${encodeURIComponent(rec.commission_id)}&select=client_id,title`, { headers: sbHeaders(env) });
    const row = c.ok ? (await c.json())[0] : null;
    if (!row) return { status: 200, body: { ok: true, skipped: true } };
    const subs = await audience(env, { clientId: row.client_id }, fetchImpl);
    const out = await deliver(env, subs, { title: 'Update on ' + clip(row.title, 60), body: clip((rec.stage ? rec.stage + ' · ' : '') + rec.body, 160), url: '/portal', tag: 'commission' }, fetchImpl, sendImpl);
    return { status: 200, body: { ok: true, ...out } };
  }

  if (!allow('push:' + ip, 10, 10 * 60 * 1000)) return { status: 429, body: { ok: false, error: 'rate_limited' } };

  if (input.action === 'subscribe') {
    const s = input.subscription;
    if (!validSubscription(s)) return { status: 400, body: { ok: false, error: 'invalid_subscription' } };
    const topics = Array.isArray(input.topics) ? normTopics(input.topics) : ['news'];
    let clientId = null;
    if (topics.includes('commission')) {
      const who = await whoIs(input.accessToken, env, fetchImpl);
      if (!who) return { status: 401, body: { ok: false, error: 'sign_in_required' } };
      clientId = who.id;
    }
    const row = { endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth, topics: topics.length ? topics : ['news'], client_id: clientId };
    const r = await fetchImpl(sbUrl(env) + '/rest/v1/push_subscriptions?on_conflict=endpoint', { method: 'POST', headers: sbHeaders(env, { Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(row) });
    return r.ok ? { status: 200, body: { ok: true, topics: row.topics } } : { status: 502, body: { ok: false, error: 'store_failed' } };
  }

  if (input.action === 'unsubscribe') {
    if (typeof input.endpoint !== 'string' || input.endpoint.length > 1000) return { status: 400, body: { ok: false, error: 'invalid_endpoint' } };
    await fetchImpl(sbUrl(env) + `/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(input.endpoint)}`, { method: 'DELETE', headers: sbHeaders(env) });
    return { status: 200, body: { ok: true } };
  }

  if (input.action === 'send') {
    const who = await whoIs(input.accessToken, env, fetchImpl);
    if (!who || !who.staff) return { status: 403, body: { ok: false, error: 'staff_only' } };
    if (!allow('push-send-day', Number(env.PUSH_DAILY_CAP || 10), 24 * 3600 * 1000)) return { status: 429, body: { ok: false, error: 'daily_limit' } };
    const title = clip(input.title, 60), body = clip(input.body, 160);
    let url = clip(input.url || '/', 200); if (!/^\/[\w\-\/.#?=&]*$/.test(url)) url = '/';
    if (!title || !body) return { status: 400, body: { ok: false, error: 'validation' } };
    const topic = [...PUBLIC_TOPICS, 'all'].includes(input.topic) ? input.topic : 'news';
    const subs = await audience(env, { topics: topic === 'all' ? PUBLIC_TOPICS : [topic] }, fetchImpl);
    const out = await deliver(env, subs, { title, body, url, tag: topic }, fetchImpl, sendImpl);
    return { status: 200, body: { ok: true, audience: subs.length, ...out } };
  }

  return { status: 400, body: { ok: false, error: 'unknown_action' } };
}
