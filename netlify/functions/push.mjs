// Netlify function: /api/push — subscribe, unsubscribe and (staff only) send app notifications.
// Also receives the Supabase database webhook for new commission updates.
import { handlePush } from '../../server/push-core.mjs';

export default async (req, context) => {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  if (req.method !== 'POST') return new Response(JSON.stringify({ ok: false, error: 'method_not_allowed' }), { status: 405, headers: { ...headers, Allow: 'POST' } });
  const raw = await req.text();
  if (raw.length > 10000) return new Response(JSON.stringify({ ok: false, error: 'too_large' }), { status: 413, headers });
  let body = null; try { body = JSON.parse(raw); } catch {}
  const out = await handlePush(body, { ip: context?.ip || 'unknown', origin: req.headers.get('origin') || '', webhookSecret: req.headers.get('x-webhook-secret') || '', env: process.env });
  return new Response(JSON.stringify(out.body), { status: out.status, headers });
};

/* Edge rate limit (all Netlify plans): 30 requests a minute per visitor. */
export const config = { path: '/api/push', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
