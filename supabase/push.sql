-- Khumalo app notifications: run once in Supabase → SQL Editor (after schema.sql).
-- Only the website's server (with the secret key) can read or write this table; visitors cannot.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  p256dh text not null,
  auth text not null,
  topics text[] not null default '{news}',
  client_id uuid references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
-- No policies on purpose: the anon/publishable key gets no access at all.
create index if not exists push_subscriptions_client on public.push_subscriptions (client_id);
-- Event notifications already sent (so the daily job never sends the same one twice).
create table if not exists public.event_notices (
  key text primary key check (char_length(key) <= 200),
  sent_at timestamptz not null default now()
);
alter table public.event_notices enable row level security;
-- Older subscriptions chose 'events': move them to the new international and South Africa topics.
update public.push_subscriptions set topics = array(select distinct unnest(array_remove(topics, 'events') || array['intl','local'])) where 'events' = any(topics);
