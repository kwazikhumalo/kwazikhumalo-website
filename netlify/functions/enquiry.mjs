// Netlify function: POST /api/enquiry
import { handleEnquiry } from '../../server/enquiry-core.mjs';

export default async (req, context) => {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  if (req.method !== 'POST') return new Response(JSON.stringify({ delivered: false, error: 'method_not_allowed' }), { status: 405, headers: { ...headers, Allow: 'POST' } });
  const raw = await req.text();
  if (raw.length > 20000) return new Response(JSON.stringify({ delivered: false, error: 'too_large' }), { status: 413, headers });
  let body = null; try { body = JSON.parse(raw); } catch {}
  const out = await handleEnquiry(body, { ip: context?.ip || 'unknown', env: process.env });
  return new Response(JSON.stringify(out.body), { status: out.status, headers });
};

export const config = { path: '/api/enquiry' };
