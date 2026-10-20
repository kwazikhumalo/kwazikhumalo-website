// KHUMALO — safe outgoing requests from the server functions.
//   • Timeout: every call to Supabase, Resend or the events feed gives up after 8 seconds,
//     so a slow provider can never hang a function until Netlify kills it.
//   • Retries with exponential backoff and jitter (0.3 s, 0.6 s… plus a random 0–0.2 s),
//     honouring Retry-After, for network errors and 429/502/503/504 only.
//   • Only safe-to-repeat requests are retried: GET, HEAD, PUT, DELETE, upserts
//     (Prefer: resolution=…) and anything carrying an Idempotency-Key. A plain POST is never
//     retried, so nothing is ever created or sent twice.
const RETRY_STATUS = new Set([429, 502, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function isIdempotent(opts = {}) {
  const m = (opts.method || 'GET').toUpperCase(), h = opts.headers || {};
  const get = (k) => h[k] ?? h[k.toLowerCase()] ?? (typeof h.get === 'function' ? h.get(k) : undefined);
  return ['GET', 'HEAD', 'PUT', 'DELETE'].includes(m) || /resolution=/.test(get('Prefer') || '') || !!get('Idempotency-Key');
}

/** Wrap a fetch function with timeouts and safe retries. */
export function resilient(fetchImpl = fetch, { timeout = 8000, retries = 2, base = 300, wait = sleep } = {}) {
  return async function (url, opts = {}) {
    const canRetry = isIdempotent(opts);
    for (let attempt = 0; ; attempt++) {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeout);
      try {
        const res = await fetchImpl(url, { ...opts, signal: ctl.signal });
        if (!canRetry || attempt >= retries || !RETRY_STATUS.has(res.status)) return res;
        const ra = Number(res.headers && typeof res.headers.get === 'function' ? res.headers.get('retry-after') : NaN);
        await wait(Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 3000) : base * 2 ** attempt + Math.random() * 200);
      } catch (e) {
        if (!canRetry || attempt >= retries) throw e;
        await wait(base * 2 ** attempt + Math.random() * 200);
      } finally { clearTimeout(timer); }
    }
  };
}
