-- Khumalo Journal newsletter: database setup.
-- Paste all of this into Supabase → SQL Editor → New query, then press Run. Safe to run once.
-- Requires schema.sql to have been run first (it uses public.is_staff()).
--
-- Visitors can add their own email address but can never read the list.
-- Only Khumalo staff can see or remove subscribers.

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 200 and email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  consent boolean not null check (consent),
  source text check (char_length(source) <= 80),
  created_at timestamptz not null default now()
);

alter table public.subscribers enable row level security;

create policy "anyone can subscribe" on public.subscribers for insert to anon, authenticated with check (consent);
create policy "staff read subscribers" on public.subscribers for select using (public.is_staff());
create policy "staff remove subscribers" on public.subscribers for delete using (public.is_staff());

-- To export the list: Supabase → Table Editor → subscribers → Export to CSV.
-- To remove someone who asks to unsubscribe: delete their row.
