// Vercel serverless function: GET /api/challenge (invisible CAPTCHA puzzle)
import { createChallenge, originAllowed, allow } from '../server/guard.mjs';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (req.headers.origin && !originAllowed(req.headers.origin)) return res.status(403).json({ error: 'forbidden' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!allow('challenge:' + ip, 30, 60 * 1000)) return res.status(429).json({ error: 'rate_limited' });
  return res.status(200).json(createChallenge());
}
