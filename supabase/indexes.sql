-- Khumalo: database indexes (run once in Supabase → SQL Editor; safe to run again).
-- The client portal looks up builds and commissions by client, and updates by commission.
-- Without these, each lookup scans the whole table; with them it stays instant as the tables grow.
create index if not exists builds_client_created on public.builds (client_id, created_at desc);
create index if not exists commissions_client_created on public.commissions (client_id, created_at desc);
create index if not exists commission_updates_commission on public.commission_updates (commission_id, created_at desc);
create index if not exists push_subscriptions_topics on public.push_subscriptions using gin (topics);
create index if not exists event_notices_sent on public.event_notices (sent_at);
