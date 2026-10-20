// KHUMALO — event notifications for the Khumalo app.
// Runs once a day (netlify/functions/event-notices.mjs). Reads the published calendar (/events.json,
// built from data/events.json) and sends, to devices that chose that kind of event:
//   • "New on the calendar" within two days of an event being added (one notification per kind of event)
//   • a reminder seven days before an event starts
//   • for events in South Africa and local motorsport, a reminder the day before
// Every notice is recorded in Supabase (table event_notices) first, so none is ever sent twice.
// Events whose date is still to be confirmed (tbc) are announced but never reminded.
import { audience, deliver } from './push-core.mjs';
import { resilient } from './http.mjs';

const DEFAULT_URL = 'https://tpftiiyswwlfqekqqrmm.supabase.co';
const KIND = { intl: 'International', local: 'South Africa', motorsport: 'Local motorsport' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MAX_PER_RUN = 8; // cost and annoyance ceiling

/** Today's date in Cape Town, as YYYY-MM-DD. */
export const capeToday = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' });
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const day = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
export const when = (e) => {
  if (e.tbc) { const [y, m] = e.start.split('-').map(Number); return `${['January','February','March','April','May','June','July','August','September','October','November','December'][m - 1]} ${y}, date to be confirmed`; }
  return e.end && e.end !== e.start ? `${day(e.start)}–${day(e.end)} ${e.end.slice(0, 4)}` : `${day(e.start)} ${e.start.slice(0, 4)}`;
};

/** Work out what is due today. Pure: no network. */
export function dueNotices(events, today) {
  const out = [];
  const upcoming = events.filter((e) => (e.tbc ? e.start.slice(0, 7) >= today.slice(0, 7) : (e.end || e.start) >= today));
  // 1. New events, grouped by kind
  for (const cat of Object.keys(KIND)) {
    const fresh = upcoming.filter((e) => e.cat.includes(cat) && e.added && e.added <= today && e.added >= addDays(today, -2));
    if (!fresh.length) continue;
    const body = fresh.length === 1
      ? `${fresh[0].title} · ${when(fresh[0])} · ${fresh[0].place}`
      : `${fresh.slice(0, 3).map((e) => e.title).join(', ')}${fresh.length > 3 ? ` and ${fresh.length - 3} more` : ''}`;
    out.push({ keys: fresh.map((e) => `new:${e.id}:${cat}`), topics: [cat], payload: { title: fresh.length === 1 ? `New on the calendar · ${KIND[cat]}` : `${fresh.length} new events · ${KIND[cat]}`, body, url: '/events#' + cat, tag: 'events-new-' + cat } });
  }
  // 2. Reminders
  for (const e of upcoming) {
    if (e.tbc) continue;
    if (e.start === addDays(today, 7)) out.push({ keys: [`week:${e.id}`], topics: e.cat, payload: { title: `Next week: ${e.title}`, body: `${when(e)} · ${e.place}`, url: '/events', tag: 'event-' + e.id } });
    const home = e.cat.filter((c) => c === 'local' || c === 'motorsport');
    if (home.length && e.start === addDays(today, 1)) out.push({ keys: [`day:${e.id}`], topics: home, payload: { title: `Tomorrow: ${e.title}`, body: e.place, url: '/events', tag: 'event-' + e.id } });
  }
  return out;
}

const sbUrl = (env) => (env.SUPABASE_URL || DEFAULT_URL).replace(/\/$/, '');
const sbHeaders = (env, extra = {}) => { const k = env.SUPABASE_SERVICE_ROLE_KEY; const h = { apikey: k, 'Content-Type': 'application/json', ...extra }; if (/^eyJ/.test(k || '')) h.Authorization = 'Bearer ' + k; return h; };

/** Record the notice; true only the first time (so a retried run can't send it twice). */
async function claim(env, keys, fetchImpl) {
  const r = await fetchImpl(sbUrl(env) + '/rest/v1/event_notices?on_conflict=key', { method: 'POST', headers: sbHeaders(env, { Prefer: 'resolution=ignore-duplicates,return=representation' }), body: JSON.stringify(keys.map((key) => ({ key }))) });
  if (!r.ok) throw new Error('event_notices table missing or unreachable (run supabase/push.sql)');
  const rows = await r.json();
  return Array.isArray(rows) && rows.length > 0;
}

export async function runEventNotices({ env = process.env, now = new Date(), fetchImpl = fetch, sendImpl } = {}) {
  fetchImpl = resilient(fetchImpl);
  if (!env.SUPABASE_SERVICE_ROLE_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_PUBLIC_KEY) return { ok: false, error: 'not_configured' };
  const src = env.EVENTS_URL || `${(env.URL || 'https://khumalo.co').replace(/\/$/, '')}/events.json`;
  const res = await fetchImpl(src, { headers: { accept: 'application/json' } });
  if (!res.ok) return { ok: false, error: 'calendar_unreachable' };
  const { events = [] } = await res.json();
  const today = capeToday(now), due = dueNotices(events, today).slice(0, MAX_PER_RUN), log = [];
  for (const n of due) {
    if (!(await claim(env, n.keys, fetchImpl))) { log.push({ title: n.payload.title, skipped: 'already sent' }); continue; }
    const subs = await audience(env, { topics: n.topics }, fetchImpl);
    const r = await deliver(env, subs, n.payload, fetchImpl, sendImpl);
    log.push({ title: n.payload.title, audience: subs.length, ...r });
  }
  return { ok: true, today, notices: log };
}
