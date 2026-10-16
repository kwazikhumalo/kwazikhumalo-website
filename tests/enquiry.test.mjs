import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleEnquiry, validate, compose } from '../server/enquiry-core.mjs';

const good = { type: 'commission', name: 'Thandi Mokoena', email: 'thandi@example.com', consent: true, message: 'Interested in A28', elapsed: 40 };
let ipN = 0; const ip = () => 'test-' + (ipN++);

test('rejects missing required fields', async () => {
  const r = await handleEnquiry({ type: 'commission', elapsed: 40 }, { ip: ip(), env: {} });
  assert.equal(r.status, 400); assert.equal(r.body.delivered, false);
  assert.deepEqual(r.body.fields.sort(), ['consent', 'email', 'name']);
});

test('sourcing requires a vehicle', () => {
  const v = validate({ ...good, type: 'sourcing' });
  assert.equal(v.error, 'validation'); assert.ok(v.fields.includes('vehicle'));
});

test('without an email key it reports not configured, never delivered', async () => {
  const r = await handleEnquiry(good, { ip: ip(), env: {} });
  assert.equal(r.status, 503); assert.equal(r.body.delivered, false); assert.equal(r.body.error, 'not_configured');
});

test('sends through Resend and returns a reference', async () => {
  let sent = null;
  const fetchImpl = async (url, opts) => { sent = { url, body: JSON.parse(opts.body), auth: opts.headers.Authorization }; return { ok: true }; };
  const r = await handleEnquiry(good, { ip: ip(), env: { RESEND_API_KEY: 'k', ENQUIRY_TO: 'team@example.com' }, fetchImpl });
  assert.equal(r.status, 200); assert.equal(r.body.delivered, true); assert.match(r.body.ref, /^KH-/);
  assert.equal(sent.url, 'https://api.resend.com/emails'); assert.equal(sent.auth, 'Bearer k');
  assert.deepEqual(sent.body.to, ['team@example.com']); assert.equal(sent.body.reply_to, 'thandi@example.com');
});

test('a failed send is reported as not delivered', async () => {
  const r = await handleEnquiry(good, { ip: ip(), env: { RESEND_API_KEY: 'k' }, fetchImpl: async () => ({ ok: false }) });
  assert.equal(r.status, 502); assert.equal(r.body.delivered, false);
});

test('escapes HTML in the email', () => {
  const m = compose({ type: 'general', name: '<b>x</b>', email: 'a@b.co', message: '<script>alert(1)</script>' }, 'KH-1');
  assert.ok(!m.html.includes('<script>')); assert.ok(m.html.includes('&lt;script&gt;'));
});

test('honeypot submissions are dropped without sending', async () => {
  let called = false;
  const r = await handleEnquiry({ ...good, company: 'spam' }, { ip: ip(), env: { RESEND_API_KEY: 'k' }, fetchImpl: async () => { called = true; return { ok: true }; } });
  assert.equal(r.status, 200); assert.equal(called, false);
});

test('rate limits repeated submissions from one address', async () => {
  const addr = ip(); let last;
  for (let i = 0; i < 6; i++) last = await handleEnquiry(good, { ip: addr, env: {} });
  assert.equal(last.status, 429);
});

test('invalid build codes are discarded', () => {
  const v = validate({ ...good, type: 'configuration', build: '<x>' });
  assert.equal(v.data.build, undefined);
});
