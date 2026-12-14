import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { handleEnquiry, validate, compose } from '../server/enquiry-core.mjs';
import { createChallenge, verifySolution, takeDailyQuota, originAllowed, _reset } from '../server/guard.mjs';

const ENV = { ALLOW_NO_ORIGIN: '1', POW_SECRET: 'test-secret' };
const solve = (env = ENV) => { const c = createChallenge(env); for (let n = 0; n <= c.maxnumber; n++) if (createHash('sha256').update(c.salt + n).digest('hex') === c.challenge) return { salt: c.salt, number: n, challenge: c.challenge, signature: c.signature }; };

const base = { type: 'team', name: 'Thandi Mokoena', email: 'thandi@example.com', consent: true, message: 'Interested in the esports team', elapsed: 40 };
let em = 0; const good = () => ({ ...base, email: `t${em++}@example.com`, pow: solve() });
let ipN = 0; const ip = () => 'test-' + (ipN++);

test('rejects missing required fields', async () => {
  const r = await handleEnquiry({ type: 'team', elapsed: 40, pow: solve() }, { ip: ip(), env: ENV });
  assert.equal(r.status, 400); assert.equal(r.body.delivered, false);
  assert.deepEqual(r.body.fields.sort(), ['consent', 'email', 'name']);
});

test('retired enquiry types (cars, restoration, sourcing) fall back to general', () => {
  for (const type of ['commission', 'viewing', 'restoration', 'sourcing', 'configuration', 'acquisition']) assert.equal(validate({ ...base, type }).data.type, 'general');
});

test('without an email key it reports not configured, never delivered', async () => {
  const r = await handleEnquiry(good(), { ip: ip(), env: ENV });
  assert.equal(r.status, 503); assert.equal(r.body.delivered, false); assert.equal(r.body.error, 'not_configured');
});

test('sends through Resend and returns a reference', async () => {
  let sent = null;
  const fetchImpl = async (url, opts) => { sent = { url, body: JSON.parse(opts.body), auth: opts.headers.Authorization }; return { ok: true }; };
  const g = good(); const r = await handleEnquiry(g, { ip: ip(), env: { ...ENV, RESEND_API_KEY: 'k', ENQUIRY_TO: 'team@example.com' }, fetchImpl });
  assert.equal(r.status, 200); assert.equal(r.body.delivered, true); assert.match(r.body.ref, /^KH-/);
  assert.equal(sent.url, 'https://api.resend.com/emails'); assert.equal(sent.auth, 'Bearer k');
  assert.deepEqual(sent.body.to, ['team@example.com']); assert.equal(sent.body.reply_to, g.email);
});

test('a failed send is reported as not delivered', async () => {
  const r = await handleEnquiry(good(), { ip: ip(), env: { ...ENV, RESEND_API_KEY: 'k' }, fetchImpl: async () => ({ ok: false }) });
  assert.equal(r.status, 502); assert.equal(r.body.delivered, false);
});

test('escapes HTML in the email', () => {
  const m = compose({ type: 'general', name: '<b>x</b>', email: 'a@b.co', message: '<script>alert(1)</script>' }, 'KH-1');
  assert.ok(!m.html.includes('<script>')); assert.ok(m.html.includes('&lt;script&gt;'));
});

test('honeypot submissions are dropped without sending', async () => {
  let called = false;
  const r = await handleEnquiry({ ...good(), company: 'spam' }, { ip: ip(), env: { ...ENV, RESEND_API_KEY: 'k' }, fetchImpl: async () => { called = true; return { ok: true }; } });
  assert.equal(r.status, 200); assert.equal(called, false);
});

test('rate limits repeated submissions from one address', async () => {
  const addr = ip(); let last;
  for (let i = 0; i < 6; i++) last = await handleEnquiry(good(), { ip: addr, env: ENV });
  assert.equal(last.status, 429);
});

test('invalid build codes are discarded', () => {
  const v = validate({ ...base, type: 'configuration', build: '<x>' });
  assert.equal(v.data.build, undefined);
});

test('invisible CAPTCHA: missing, forged, reused or expired puzzles are refused', async () => {
  const noPow = await handleEnquiry({ ...base, email: 'x1@example.com' }, { ip: ip(), env: ENV });
  assert.equal(noPow.status, 400); assert.equal(noPow.body.error, 'challenge_failed');
  const p = solve();
  assert.equal(verifySolution({ ...p, signature: 'f'.repeat(64) }, ENV), false, 'forged signature');
  assert.equal(verifySolution({ ...p, number: p.number + 1 }, ENV), false, 'wrong answer');
  assert.equal(verifySolution(p, ENV), true, 'genuine answer');
  assert.equal(verifySolution(p, ENV), false, 'used twice');
  const old = solve(); assert.equal(verifySolution(old, ENV, Date.now() + 11 * 60 * 1000), false, 'expired');
});

test('only khumalo.co pages may call the function', async () => {
  const r = await handleEnquiry(good(), { ip: ip(), origin: 'https://evil.example', env: {} });
  assert.equal(r.status, 403);
  assert.ok(originAllowed('https://khumalo.co', {})); assert.ok(originAllowed('https://deploy-preview-2--khumalo.netlify.app', {}));
  assert.ok(!originAllowed('', {}));
});

test('per-email limit: the same address cannot send more than 3 an hour', async () => {
  let last; const e = 'same@example.com';
  for (let i = 0; i < 4; i++) last = await handleEnquiry({ ...base, email: e, pow: solve() }, { ip: ip(), env: ENV });
  assert.equal(last.status, 429);
});

test('daily quota caps emails sent (cost control)', async () => {
  const env = { ...ENV, RESEND_API_KEY: 'k', ENQUIRY_DAILY_CAP: '2' }; let sent = 0, last;
  _reset();
  for (let i = 0; i < 3; i++) last = await handleEnquiry(good(), { ip: ip(), env, fetchImpl: async () => { sent++; return { ok: true }; } });
  assert.equal(sent, 2); assert.equal(last.status, 429); assert.equal(last.body.error, 'daily_limit');
});
