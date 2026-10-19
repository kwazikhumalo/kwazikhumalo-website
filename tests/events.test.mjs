import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import webpush from 'web-push';
import { dueNotices, runEventNotices, capeToday, when } from '../server/events-core.mjs';

const EV = [
  { id: 'a', title: 'Goodwood Revival', cat: ['intl'], start: '2027-09-17', end: '2027-09-19', place: 'Goodwood', added: '2026-10-19' },
  { id: 'b', title: 'Simola Hillclimb', cat: ['local', 'motorsport'], start: '2027-04-29', end: '2027-05-02', place: 'Knysna', added: '2026-10-01' },
  { id: 'c', title: 'Cars in the Park', cat: ['local'], start: '2027-08-01', tbc: true, place: 'Pretoria', added: '2026-10-20' },
];

test('the calendar data is valid', () => {
  const { events } = JSON.parse(fs.readFileSync('data/events.json', 'utf8'));
  const ids = new Set();
  for (const e of events) {
    assert.ok(!ids.has(e.id), 'duplicate id ' + e.id); ids.add(e.id);
    assert.ok(e.cat.length && e.cat.every((c) => ['intl', 'local', 'motorsport'].includes(c)), e.id);
    assert.match(e.start, /^\d{4}-\d{2}-\d{2}$/); assert.match(e.added, /^\d{4}-\d{2}-\d{2}$/);
    if (!e.tbc) assert.ok((e.end || e.start) >= e.start, e.id);
    assert.match(e.url, /^https:\/\//); assert.ok(e.title && e.place && e.blurb, e.id);
  }
});

test('announces new events, grouped by kind', () => {
  const due = dueNotices(EV, '2026-10-20');
  const intl = due.find((n) => n.topics[0] === 'intl'), local = due.find((n) => n.topics[0] === 'local');
  assert.match(intl.payload.title, /New on the calendar/); assert.match(intl.payload.body, /Goodwood Revival · 17 Sep–19 Sep 2027/);
  assert.match(local.payload.body, /Cars in the Park · August 2027, date to be confirmed/);
  assert.ok(!due.some((n) => n.keys.includes('new:b:local')), 'old additions are not re-announced');
  assert.equal(dueNotices(EV, '2026-10-24').filter((n) => n.keys[0].startsWith('new:')).length, 0);
});

test('reminds a week before, and the day before for local events', () => {
  const week = dueNotices(EV, '2027-04-22');
  assert.ok(week.some((n) => n.payload.title === 'Next week: Simola Hillclimb' && n.topics.join() === 'local,motorsport'));
  const dayB = dueNotices(EV, '2027-04-28');
  assert.ok(dayB.some((n) => n.payload.title === 'Tomorrow: Simola Hillclimb'));
  assert.ok(!dueNotices(EV, '2027-09-16').some((n) => /Tomorrow/.test(n.payload.title)), 'no day-before for international');
  assert.ok(!dueNotices(EV, '2027-07-25').length, 'no reminders for unconfirmed dates');
});

test('Cape Town date is used for "today"', () => {
  assert.equal(capeToday(new Date('2027-04-21T22:30:00Z')), '2027-04-22');
  assert.equal(when({ start: '2027-01-29', end: '2027-01-29' }), '29 Jan 2027');
});

test('daily job sends each notice once', async () => {
  const keys = webpush.generateVAPIDKeys();
  const env = { SUPABASE_SERVICE_ROLE_KEY: 'k', VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey, URL: 'https://khumalo.co' };
  const claimed = new Set(); const queries = []; const sent = [];
  const fetchImpl = async (url, o = {}) => {
    const json = (x) => ({ ok: true, status: 200, json: async () => x });
    if (url.endsWith('/events.json')) return json({ events: EV });
    if (url.includes('/event_notices')) { const rows = JSON.parse(o.body).filter((r) => !claimed.has(r.key)); rows.forEach((r) => claimed.add(r.key)); return json(rows); }
    if (url.includes('/push_subscriptions')) { queries.push(url); return json([{ endpoint: 'e', p256dh: 'p', auth: 'a' }]); }
    return json({});
  };
  const sendImpl = async (s, d) => sent.push(JSON.parse(d));
  const now = new Date('2027-04-22T06:00:00Z');
  const r1 = await runEventNotices({ env, now, fetchImpl, sendImpl });
  assert.ok(r1.ok); assert.equal(sent.length, 1); assert.equal(sent[0].title, 'Next week: Simola Hillclimb');
  assert.ok(queries[0].includes('topics=ov.%7Blocal,motorsport%7D'));
  await runEventNotices({ env, now, fetchImpl, sendImpl });
  assert.equal(sent.length, 1, 'second run sends nothing');
  assert.equal((await runEventNotices({ env: {}, fetchImpl })).error, 'not_configured');
});
