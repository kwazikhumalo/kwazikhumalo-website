// Netlify function: POST /api/enquiry and GET /api/challenge (invisible CAPTCHA puzzle).
import { handleEnquiry } from '../../server/enquiry-core.mjs';
import { createChallenge, originAllowed } from '../../server/guard.mjs';

export default async (req, context) => {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  const url = new URL(req.url), origin = req.headers.get('origin') || '';
  if (url.pathname.endsWith('/challenge')) {
    if (req.method !== 'GET') return new Response(JSON.stringify({ error: 'method_not_allowed' }), { status: 405, headers: { ...headers, Allow: 'GET' } });
    if (origin && !originAllowed(origin)) return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers });
    return new Response(JSON.stringify(createChallenge()), { status: 200, headers });
  }
  if (req.method !== 'POST') return new Response(JSON.stringify({ delivered: false, error: 'method_not_allowed' }), { status: 405, headers: { ...headers, Allow: 'POST' } });
  if (!(req.headers.get('content-type') || '').includes('application/json')) return new Response(JSON.stringify({ delivered: false, error: 'unsupported_type' }), { status: 415, headers });
  const raw = await req.text();
  if (raw.length > 20000) return new Response(JSON.stringify({ delivered: false, error: 'too_large' }), { status: 413, headers });
  let body = null; try { body = JSON.parse(raw); } catch {}
  const out = await handleEnquiry(body, { ip: context?.ip || 'unknown', origin, env: process.env });
  return new Response(JSON.stringify(out.body), { status: out.status, headers });
};

/* Netlify enforces this at its edge before the function even runs (all plans):
   at most 20 requests a minute from one visitor across both paths, then HTTP 429. */
export const config = {
  path: ['/api/enquiry', '/api/challenge'],
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
