// KHUMALO — enquiry handling shared by the Vercel and Netlify functions.
// Delivers enquiries by email through Resend (https://resend.com).
// Environment variables:
//   RESEND_API_KEY  required to send. Without it the endpoint answers 503 and the site
//                   tells the visitor plainly that nothing was sent.
//   ENQUIRY_TO      inbox that receives enquiries (default khumaloautomobiles@outlook.com)
//   ENQUIRY_FROM    verified sender, e.g. "Khumalo Website <enquiries@khumalo.co>"
//   ENQUIRY_DAILY_CAP  most enquiry emails sent per day (default 50): a hard cost ceiling
//   POW_SECRET      optional secret for the invisible CAPTCHA (derived from RESEND_API_KEY if unset)
import { verifySolution, allow, takeDailyQuota, originAllowed } from './guard.mjs';
import { resilient } from './http.mjs';
import { createHash } from 'node:crypto';

const TYPES = {
  commission: 'Project A28', configuration: 'Atelier build', viewing: 'Private presentation',
  sourcing: 'Vehicle sourcing', restoration: 'Restoration', general: 'General'
};
const LIMITS = { name: 120, email: 200, phone: 40, country: 80, vehicle: 160, years: 60, specification: 400, budget: 40, timeline: 40, message: 4000, build: 20, buildSummary: 600, listing: 80, page: 80 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ref = () => 'KH-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();

export function validate(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'invalid_body' };
  const d = {};
  for (const [k, max] of Object.entries(LIMITS)) if (input[k] != null) d[k] = clean(input[k], max);
  const t = input.type === 'acquisition' ? 'sourcing' : input.type;
  d.type = TYPES[t] ? t : 'general';
  const errors = [];
  if (!d.name) errors.push('name');
  if (!d.email || !EMAIL_RE.test(d.email)) errors.push('email');
  if (input.consent !== true) errors.push('consent');
  if (d.type === 'sourcing' && !d.vehicle) errors.push('vehicle');
  if (d.build && !/^KHA28-[0-9A-Z]{6}$/i.test(d.build)) delete d.build;
  return errors.length ? { error: 'validation', fields: errors } : { data: d };
}

export function isBot(input) {
  return Boolean(input && (input.company || (typeof input.elapsed === 'number' && input.elapsed < 2)));
}

export function compose(d, reference) {
  const rows = [['Enquiry', TYPES[d.type]], ['Reference', reference], ['Name', d.name], ['Email', d.email], ['Phone', d.phone], ['Country', d.country],
    ['Atelier build', d.build], ['Build', d.buildSummary], ['Listing', d.listing], ['Vehicle', d.vehicle], ['Years', d.years],
    ['Specification', d.specification], ['Budget', d.budget], ['Timeline', d.timeline]].filter(([, v]) => v);
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + (d.message ? `\n\n${d.message}` : '') + `\n\nSent from khumalo.co${d.page || ''}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#151614"><h2 style="font-weight:400">${esc(TYPES[d.type])} enquiry</h2><table cellpadding="6" style="border-collapse:collapse">` +
    rows.map(([k, v]) => `<tr><td style="color:#6b675f;vertical-align:top">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('') +
    `</table>${d.message ? `<p style="white-space:pre-wrap;border-top:1px solid #ddd;padding-top:12px">${esc(d.message)}</p>` : ''}</div>`;
  return { subject: `[Khumalo] ${TYPES[d.type]} enquiry from ${d.name}`, text, html };
}

/** Handle one enquiry. Returns { status, body }. */
export async function handleEnquiry(input, { env = process.env, ip = 'unknown', origin = '', fetchImpl = fetch } = {}) {
  if (!originAllowed(origin, env)) return { status: 403, body: { delivered: false, error: 'forbidden' } };
  if (!allow('ip:' + ip, 5, 10 * 60 * 1000)) return { status: 429, body: { delivered: false, error: 'rate_limited' } };

  if (isBot(input)) return { status: 200, body: { delivered: true, ref: ref() } }; // silently drop spam
  if (!verifySolution(input && input.pow, env)) return { status: 400, body: { delivered: false, error: 'challenge_failed' } };

  const v = validate(input);
  if (v.error) return { status: 400, body: { delivered: false, error: v.error, fields: v.fields } };
  if (!allow('email:' + v.data.email.toLowerCase(), 3, 60 * 60 * 1000)) return { status: 429, body: { delivered: false, error: 'rate_limited' } };

  if (!env.RESEND_API_KEY) return { status: 503, body: { delivered: false, error: 'not_configured' } };
  if (!takeDailyQuota(env)) return { status: 429, body: { delivered: false, error: 'daily_limit' } };

  const reference = ref(), mail = compose(v.data, reference);
  try {
    // Same enquiry sent twice (double tap, flaky signal) → one email: Resend drops repeats of a key for 24 hours.
    const idem = createHash('sha256').update(JSON.stringify([v.data, new Date().toISOString().slice(0, 10)])).digest('hex').slice(0, 40);
    const r = await resilient(fetchImpl)('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': 'enq-' + idem },
      body: JSON.stringify({
        from: env.ENQUIRY_FROM || 'Khumalo Website <onboarding@resend.dev>',
        to: [env.ENQUIRY_TO || 'khumaloautomobiles@outlook.com'],
        reply_to: v.data.email, subject: mail.subject, text: mail.text, html: mail.html
      })
    });
    if (!r.ok) return { status: 502, body: { delivered: false, error: 'send_failed' } };
    return { status: 200, body: { delivered: true, ref: reference } };
  } catch {
    return { status: 502, body: { delivered: false, error: 'send_failed' } };
  }
}
