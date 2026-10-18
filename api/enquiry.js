// Vercel serverless function: POST /api/enquiry
import { handleEnquiry } from '../server/enquiry-core.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ delivered: false, error: 'method_not_allowed' }); }
  if (!String(req.headers['content-type'] || '').includes('application/json')) return res.status(415).json({ delivered: false, error: 'unsupported_type' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (JSON.stringify(body || {}).length > 20000) return res.status(413).json({ delivered: false, error: 'too_large' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const out = await handleEnquiry(body, { ip, origin: req.headers.origin || '' });
  return res.status(out.status).json(out.body);
}
