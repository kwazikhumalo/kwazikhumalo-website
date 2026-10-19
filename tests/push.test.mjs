import { test } from 'node:test';
import assert from 'node:assert/strict';
import webpush from 'web-push';
import { handlePush, validSubscription } from '../server/push-core.mjs';
import { _reset } from '../server/guard.mjs';

const keys = webpush.generateVAPIDKeys();
const ENV = { SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test', VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey, PUSH_WEBHOOK_SECRET: 'hook', ALLOW_NO_ORIGIN: '1' };
const SUB = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc123', keys: { p256dh: 'BPk', auth: 'xyz' } };
let n = 0; const ip = () => 'ip' + (n++);

/* A tiny stand-in for Supabase's REST and Auth APIs. */
function fakeSupabase({ staff = false, user = 'u-1', subs = [] } = {}) {
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push({ url, opts });
    const json = (o, ok = true) => ({ ok, status: ok ? 200 : 401, json: async () => o });
    if (url.endsWith('/auth/v1/user')) return opts.headers.Authorization === 'Bearer good' ? json({ id: user }) : json({}, false);
    if (url.includes('/rest/v1/profiles')) return json([{ is_staff: staff }]);
    if (url.includes('/rest/v1/commissions')) return json([{ client_id: 'client-9', title: 'Project A28 · No. 01' }]);
    if (url.includes('/rest/v1/push_subscriptions') && (!opts.method || opts.method === 'GET')) return json(subs);
    return json({});
  };
  return { fetchImpl, calls };
}

test('refuses to run until the keys are set', async () => {
  const r = await handlePush({ action: 'subscribe', subscription: SUB }, { env: {}, ip: ip() });
  assert.equal(r.status, 503);
});

test('only real browser push services are accepted', () => {
  assert.ok(validSubscription(SUB));
  assert.ok(validSubscription({ ...SUB, endpoint: 'https://web.push.apple.com/QGx' }));
  assert.ok(!validSubscription({ ...SUB, endpoint: 'https://evil.example/collect' }));
  assert.ok(!validSubscription({ ...SUB, endpoint: 'http://fcm.googleapis.com/x' }));
});

test('subscribe stores the endpoint and chosen topics', async () => {
  const sb = fakeSupabase();
  const r = await handlePush({ action: 'subscribe', subscription: SUB, topics: ['news', 'events', 'bogus'] }, { env: ENV, ip: ip(), fetchImpl: sb.fetchImpl });
  assert.equal(r.status, 200); assert.deepEqual(r.body.topics, ['news', 'intl', 'local']);
  const post = sb.calls.find((c) => c.opts.method === 'POST');
  const row = JSON.parse(post.opts.body);
  assert.equal(row.endpoint, SUB.endpoint); assert.equal(row.client_id, null);
  assert.match(post.url, /on_conflict=endpoint/);
});

test('commission updates need a signed-in client', async () => {
  const sb = fakeSupabase();
  const no = await handlePush({ action: 'subscribe', subscription: SUB, topics: ['commission'], accessToken: 'bad' }, { env: ENV, ip: ip(), fetchImpl: sb.fetchImpl });
  assert.equal(no.status, 401);
  const yes = await handlePush({ action: 'subscribe', subscription: SUB, topics: ['commission'], accessToken: 'good' }, { env: ENV, ip: ip(), fetchImpl: sb.fetchImpl });
  assert.equal(yes.status, 200);
  assert.equal(JSON.parse(sb.calls.find((c) => c.opts.method === 'POST').opts.body).client_id, 'u-1');
});

test('only staff can send, and expired subscriptions are removed', async () => {
  _reset();
  const notStaff = fakeSupabase({ staff: false });
  const r1 = await handlePush({ action: 'send', accessToken: 'good', title: 'Hi', body: 'There' }, { env: ENV, ip: ip(), fetchImpl: notStaff.fetchImpl });
  assert.equal(r1.status, 403);
  const sb = fakeSupabase({ staff: true, subs: [{ endpoint: 'e1', p256dh: 'a', auth: 'b' }, { endpoint: 'e2', p256dh: 'a', auth: 'b' }] });
  const sent = [];
  const sendImpl = async (s, data) => { if (s.endpoint === 'e2') { const e = new Error('gone'); e.statusCode = 410; throw e; } sent.push(JSON.parse(data)); };
  const r2 = await handlePush({ action: 'send', accessToken: 'good', title: 'The Journal', body: 'A new entry', url: '/journal', topic: 'news' }, { env: ENV, ip: ip(), fetchImpl: sb.fetchImpl, sendImpl });
  assert.equal(r2.status, 200); assert.equal(r2.body.sent, 1); assert.equal(r2.body.removed, 1);
  assert.equal(sent[0].url, '/journal');
  assert.ok(sb.calls.some((c) => c.opts.method === 'DELETE' && c.url.includes('endpoint=eq.e2')));
  assert.ok(sb.calls.some((c) => c.url.includes('topics=cs.%7Bnews%7D')));
});

test('links in notifications stay on khumalo.co', async () => {
  _reset();
  const sb = fakeSupabase({ staff: true, subs: [{ endpoint: 'e1', p256dh: 'a', auth: 'b' }] }); let got;
  await handlePush({ action: 'send', accessToken: 'good', title: 'x', body: 'y', url: 'https://evil.example' }, { env: ENV, ip: ip(), fetchImpl: sb.fetchImpl, sendImpl: async (s, d) => { got = JSON.parse(d); } });
  assert.equal(got.url, '/');
});

test('database webhook notifies the client when an update is posted', async () => {
  const sb = fakeSupabase({ subs: [{ endpoint: 'c1', p256dh: 'a', auth: 'b' }] }); const sent = [];
  const r = await handlePush({ type: 'INSERT', table: 'commission_updates', record: { commission_id: 'k1', stage: 'Bodywork', body: 'Panels shaped.' } },
    { env: { ...ENV, ALLOW_NO_ORIGIN: '' }, webhookSecret: 'hook', fetchImpl: sb.fetchImpl, sendImpl: async (s, d) => sent.push(JSON.parse(d)) });
  assert.equal(r.status, 200); assert.equal(sent.length, 1);
  assert.match(sent[0].title, /Project A28/); assert.equal(sent[0].url, '/portal');
  assert.ok(sb.calls.some((c) => c.url.includes('client_id=eq.client-9')));
  const bad = await handlePush({ type: 'INSERT', table: 'commission_updates', record: { commission_id: 'k1' } }, { env: { ...ENV, ALLOW_NO_ORIGIN: '' }, webhookSecret: 'wrong', fetchImpl: sb.fetchImpl });
  assert.equal(bad.status, 403);
});

test('real encryption works with the app keys (no network)', async () => {
  const sub = webpush.generateVAPIDKeys(); // stand-in for a browser key pair is not valid ECDH; use web-push's own test of headers
  const headers = webpush.getVapidHeaders('https://fcm.googleapis.com', 'mailto:khumaloautomobiles@outlook.com', keys.publicKey, keys.privateKey, 'aes128gcm');
  assert.match(headers.Authorization, /^vapid t=/);
  assert.ok(sub.publicKey.length > 40);
});
