// KHUMALO — abuse and cost protection for the website's server functions.
//
// 1. Invisible CAPTCHA: a proof-of-work challenge (the same idea as the open-source ALTCHA).
//    The server hands out a signed puzzle; the visitor's browser spends a moment solving it;
//    the server checks the answer. People never see a puzzle. Bots have to pay in CPU time
//    for every single submission. No third-party service, no cookies, no tracking.
// 2. Rate limits per visitor (IP) and per email address.
// 3. A daily quota on emails sent, so a flood can never run up costs or exhaust the
//    email provider's free allowance (Resend's free plan: 100 a day).
// 4. Origin check: only pages on khumalo.co (and its previews) may call the functions.
//
// Counters live in the function's memory, so they are best-effort per running instance.
// Netlify's own rate-limit rule (see netlify/functions/enquiry.mjs) is enforced at the edge
// on top of these.
import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const POW_MAX = 60000;              // puzzle size: about 0.2–1 s for a browser, expensive at scale
const POW_TTL = 10 * 60 * 1000;     // a puzzle is valid for 10 minutes
const used = new Map();             // solved puzzles (single use)
const buckets = new Map();          // rate-limit buckets
let day = '', dayCount = 0;

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const secretOf = (env) => env.POW_SECRET || sha256('khumalo-pow:' + (env.RESEND_API_KEY || 'development-only'));
const hmac = (secret, s) => createHmac('sha256', secret).update(s).digest('hex');
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

/** Issue a signed proof-of-work puzzle. */
export function createChallenge(env = process.env, now = Date.now()) {
  const salt = randomBytes(12).toString('hex') + '.' + (now + POW_TTL);
  const number = Math.floor(Math.random() * POW_MAX);
  const challenge = sha256(salt + number);
  return { algorithm: 'SHA-256', salt, challenge, maxnumber: POW_MAX, signature: hmac(secretOf(env), challenge) };
}

/** Check a solved puzzle: genuine, unexpired, correct and not used before. */
export function verifySolution(sol, env = process.env, now = Date.now()) {
  if (!sol || typeof sol !== 'object') return false;
  const { salt, number, challenge, signature } = sol;
  if (typeof salt !== 'string' || typeof challenge !== 'string' || typeof signature !== 'string' || !Number.isInteger(number)) return false;
  if (number < 0 || number > POW_MAX || salt.length > 64) return false;
  const exp = Number(salt.split('.')[1]); if (!exp || exp < now) return false;
  if (!safeEq(hmac(secretOf(env), challenge), signature)) return false;
  if (!safeEq(sha256(salt + number), challenge)) return false;
  if (used.has(challenge)) return false;
  used.set(challenge, exp);
  if (used.size > 5000) for (const [k, e] of used) if (e < now) used.delete(k);
  return true;
}

/** Sliding-window rate limit. Returns true if this hit is allowed. */
export function allow(key, limit, windowMs, now = Date.now()) {
  const list = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (list.length >= limit) { buckets.set(key, list); return false; }
  list.push(now); buckets.set(key, list);
  if (buckets.size > 10000) for (const [k, v] of buckets) if (!v.some((t) => now - t < 24 * 3600e3)) buckets.delete(k);
  return true;
}

/** Daily quota on emails sent by this instance. */
export function takeDailyQuota(env = process.env, now = Date.now()) {
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; }
  const cap = Number(env.ENQUIRY_DAILY_CAP || 50);
  if (dayCount >= cap) return false;
  dayCount++; return true;
}

/** Only our own pages may call the functions. Requests without an Origin (e.g. tests, curl) are refused unless allowed. */
export function originAllowed(origin, env = process.env) {
  if (!origin) return env.ALLOW_NO_ORIGIN === '1';
  try {
    const h = new URL(origin).hostname;
    return h === 'khumalo.co' || h === 'www.khumalo.co' || h.endsWith('.netlify.app') || h.endsWith('.vercel.app') || h === 'localhost' || h === '127.0.0.1' ||
      (env.EXTRA_ORIGIN && h === env.EXTRA_ORIGIN);
  } catch { return false; }
}

export function _reset() { used.clear(); buckets.clear(); day = ''; dayCount = 0; }
