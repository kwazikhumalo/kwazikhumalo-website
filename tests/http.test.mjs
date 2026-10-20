import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resilient, isIdempotent } from '../server/http.mjs';
import { health } from '../server/health-core.mjs';

const wait = async () => {};
const res = (status, headers = {}) => ({ ok: status < 400, status, headers: { get: (k) => headers[k.toLowerCase()] } });

test('retries safe requests on 503, with backoff, then succeeds', async () => {
  let n = 0; const f = resilient(async () => (++n < 3 ? res(503) : res(200)), { wait });
  assert.equal((await f('x', { method: 'GET' })).status, 200); assert.equal(n, 3);
});
test('never retries a plain POST (nothing created or sent twice)', async () => {
  let n = 0; const f = resilient(async () => { n++; return res(503); }, { wait });
  assert.equal((await f('x', { method: 'POST' })).status, 503); assert.equal(n, 1);
});
test('retries a POST that carries an idempotency key or is an upsert', () => {
  assert.ok(isIdempotent({ method: 'POST', headers: { 'Idempotency-Key': 'a' } }));
  assert.ok(isIdempotent({ method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' } }));
  assert.ok(!isIdempotent({ method: 'POST', headers: {} }));
});
test('gives up after the retry limit and on timeouts', async () => {
  let n = 0; const f = resilient(async () => { n++; throw new Error('net'); }, { wait, retries: 2 });
  await assert.rejects(f('x')); assert.equal(n, 3);
  const slow = resilient((u, o) => new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(new Error('timeout')))), { timeout: 20, retries: 0, wait });
  await assert.rejects(slow('x'), /timeout/);
});
test('does not retry client errors', async () => {
  let n = 0; const f = resilient(async () => { n++; return res(400); }, { wait });
  assert.equal((await f('x')).status, 400); assert.equal(n, 1);
});
test('health check reports without leaking keys', async () => {
  const env = { RESEND_API_KEY: 're_secret', VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'q', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_x' };
  const ok = await health({ env, fetchImpl: async () => res(200) });
  assert.equal(ok.status, 200); assert.equal(ok.body.checks.database, 'ok');
  assert.ok(!JSON.stringify(ok.body).includes('secret'));
  const bad = await health({ env: {}, fetchImpl: async () => res(200) });
  assert.equal(bad.status, 503); assert.equal(bad.body.status, 'degraded');
});
