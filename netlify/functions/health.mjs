// GET /api/health: for an uptime monitor (e.g. the free UptimeRobot or Better Stack plans). 200 = all good, 503 = something needs attention.
import { health } from '../../server/health-core.mjs';

export default async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const out = await health({ env: process.env });
  return new Response(JSON.stringify(out.body), { status: out.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
};

export const config = { path: '/api/health', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
