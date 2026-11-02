// KHUMALO — health check (GET /api/health) for uptime monitoring.
// Says whether each service is set up and whether the database answers. Never shows keys or data.
import { resilient } from './http.mjs';

export async function health({ env = process.env, fetchImpl = fetch, now = new Date() } = {}) {
  const checks = {
    email: !!env.RESEND_API_KEY,
    notifications: !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY),
    database: 'not_configured',
  };
  if (env.SUPABASE_SERVICE_ROLE_KEY) {
    const url = (env.SUPABASE_URL || 'https://tpftiiyswwlfqekqqrmm.supabase.co').replace(/\/$/, '');
    const h = { apikey: env.SUPABASE_SERVICE_ROLE_KEY }; if (/^eyJ/.test(env.SUPABASE_SERVICE_ROLE_KEY)) h.Authorization = 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY;
    const t0 = Date.now();
    try {
      const r = await resilient(fetchImpl, { timeout: 3000, retries: 1 })(url + '/rest/v1/push_subscriptions?select=id&limit=1', { headers: h });
      checks.database = r.ok ? 'ok' : 'error';
    } catch { checks.database = 'unreachable'; }
    checks.databaseMs = Date.now() - t0;
  }
  const ok = checks.email && checks.notifications && checks.database === 'ok';
  return { status: ok ? 200 : 503, body: { status: ok ? 'ok' : 'degraded', time: now.toISOString(), checks } };
}
