-- Khumalo: database-side limits (rate limiting, quotas and cost control).
-- Run once in Supabase → SQL Editor, after schema.sql and newsletter.sql.
-- Even if someone bypasses the website and calls the database directly with the public key,
-- these limits still apply.

-- Newsletter: normalise emails, and cap how fast the list can grow.
create or replace function public.subscribers_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare recent int; today int;
begin
  new.email := lower(trim(new.email));
  select count(*) into recent from public.subscribers where created_at > now() - interval '10 minutes';
  if recent >= 30 then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  select count(*) into today from public.subscribers where created_at > now() - interval '1 day';
  if today >= 300 then raise exception 'daily_limit' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists subscribers_guard on public.subscribers;
create trigger subscribers_guard before insert on public.subscribers for each row execute function public.subscribers_guard();

-- Saved builds: a client can keep at most 50, and save at most 20 an hour.
create or replace function public.builds_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.builds where client_id = new.client_id) >= 50 then raise exception 'quota_exceeded' using errcode = 'P0001'; end if;
  if (select count(*) from public.builds where client_id = new.client_id and created_at > now() - interval '1 hour') >= 20 then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists builds_guard on public.builds;
create trigger builds_guard before insert on public.builds for each row execute function public.builds_guard();
