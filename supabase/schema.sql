-- Khumalo client portal: database setup.
-- Paste all of this into Supabase → SQL Editor → New query, then press Run. Safe to run once.
--
-- Clients only ever see their own records (row-level security).
-- Only Khumalo staff (profiles.is_staff = true) can create commissions and post progress updates.

-- 1. Client profiles: one per sign-in account
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  is_staff boolean not null default false,
  created_at timestamptz not null default now()
);

-- create a profile automatically when an account is created
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- helper: is the signed-in user Khumalo staff?
create function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_staff from public.profiles where id = auth.uid()), false)
$$;

-- 2. Saved atelier builds (e.g. KHA28-214000)
create table public.builds (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles on delete cascade default auth.uid(),
  code text not null check (code ~ '^KHA28-[0-9a-z]{6}$'),
  name text check (char_length(name) <= 80),
  created_at timestamptz not null default now()
);

-- 3. Commissions (created by staff for a client)
create table public.commissions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles on delete cascade,
  title text not null,
  build_code text,
  stage text not null default 'Consultation',
  created_at timestamptz not null default now()
);

-- 4. Progress updates on a commission (posted by staff)
create table public.commission_updates (
  id uuid primary key default gen_random_uuid(),
  commission_id uuid not null references public.commissions on delete cascade,
  stage text,
  body text not null,
  created_at timestamptz not null default now()
);

-- Row-level security
alter table public.profiles enable row level security;
alter table public.builds enable row level security;
alter table public.commissions enable row level security;
alter table public.commission_updates enable row level security;

create policy "own profile or staff" on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "update own name" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and is_staff = (select p.is_staff from public.profiles p where p.id = auth.uid()));

create policy "read own builds" on public.builds for select using (client_id = auth.uid() or public.is_staff());
create policy "save own builds" on public.builds for insert with check (client_id = auth.uid());
create policy "delete own builds" on public.builds for delete using (client_id = auth.uid());

create policy "read own commissions" on public.commissions for select using (client_id = auth.uid() or public.is_staff());
create policy "staff manage commissions" on public.commissions for all using (public.is_staff()) with check (public.is_staff());

create policy "read own updates" on public.commission_updates for select using (
  public.is_staff() or exists (select 1 from public.commissions c where c.id = commission_id and c.client_id = auth.uid()));
create policy "staff manage updates" on public.commission_updates for all using (public.is_staff()) with check (public.is_staff());

-- After you have signed in once yourself, make your own account staff by running (with your email):
--   update public.profiles set is_staff = true where id = (select id from auth.users where email = 'you@khumalo.co');
