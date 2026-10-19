// Daily at 06:00 UTC (08:00 in Cape Town): new-event announcements and event reminders.
import { runEventNotices } from '../../server/events-core.mjs';

export default async () => {
  const out = await runEventNotices({ env: process.env }).catch((e) => ({ ok: false, error: String(e.message || e) }));
  console.log(JSON.stringify(out));
  return new Response(null, { status: 204 });
};

export const config = { schedule: '0 6 * * *' };
