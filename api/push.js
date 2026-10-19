// Vercel serverless function: /api/push (see netlify/functions/push.mjs)
import { handlePush } from '../server/push-core.mjs';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false, error: 'method_not_allowed' }); }
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const out = await handlePush(body, { ip, origin: req.headers.origin || '', webhookSecret: req.headers['x-webhook-secret'] || '' });
  return res.status(out.status).json(out.body);
}
