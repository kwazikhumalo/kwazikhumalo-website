// KHUMALO — enquiry handling shared by the Vercel and Netlify functions.
// Delivers enquiries by email through Resend (https://resend.com).
// Environment variables:
//   RESEND_API_KEY  required to send. Without it the endpoint answers 503 and the site
//                   tells the visitor plainly that nothing was sent.
//   ENQUIRY_TO      inbox that receives enquiries (default khumaloautomobiles@outlook.com)
//   ENQUIRY_FROM    verified sender, e.g. "Khumalo Website <enquiries@khumalo.co>"

const TYPES = {
  commission: 'Project A28', configuration: 'Atelier build', viewing: 'Private presentation',
  sourcing: 'Vehicle sourcing', restoration: 'Restoration', general: 'General'
};
const LIMITS = { name: 120, email: 200, phone: 40, country: 80, vehicle: 160, years: 60, specification: 400, budget: 40, timeline: 40, message: 4000, build: 20, buildSummary: 600, listing: 80, page: 80 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const hits = new Map(); // best-effort rate limit per function instance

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
export async function handleEnquiry(input, { env = process.env, ip = 'unknown', fetchImpl = fetch } = {}) {
  const now = Date.now(), recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (recent.length >= 5) return { status: 429, body: { delivered: false, error: 'rate_limited' } };
  hits.set(ip, [...recent, now]);

  if (isBot(input)) return { status: 200, body: { delivered: true, ref: ref() } }; // silently drop spam

  const v = validate(input);
  if (v.error) return { status: 400, body: { delivered: false, error: v.error, fields: v.fields } };

  if (!env.RESEND_API_KEY) return { status: 503, body: { delivered: false, error: 'not_configured' } };

  const reference = ref(), mail = compose(v.data, reference);
  try {
    const r = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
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
