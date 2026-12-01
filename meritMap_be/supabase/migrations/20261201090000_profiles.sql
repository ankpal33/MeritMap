-- =============================================================================
-- MeritMap Phase 8C, migration 1 of 5: private schema + user profiles
--
-- Forward-only. Apply in filename order (see supabase/README.md).
-- Fails loudly (does NOT silently skip) if public.profiles already exists, so an unexpected
-- pre-existing object is never overwritten. Run supabase/preflight first.
--
-- Rollback considerations (documented, intentionally NOT automated):
--   Nothing here is dropped automatically. To undo on a DEVELOPMENT database only:
--     drop trigger meritmap_on_auth_user_created on auth.users;
--     drop function private.handle_new_user();
--     drop table public.profiles;
--   Never run those against production data without a verified backup.
-- =============================================================================

-- A non-exposed schema for internal helpers. It is not in the PostgREST "exposed schemas"
-- list, so nothing in it is reachable as an HTTP endpoint.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Generic updated_at maintenance. SECURITY INVOKER (default): it only touches NEW.
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- profiles: one row per authenticated user. Credentials stay in auth.users; email is NOT
-- duplicated here.
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_check check (
    full_name is null
    or (
      full_name = btrim(full_name)
      and char_length(full_name) between 1 and 200
      and full_name !~ '[[:cntrl:]]'
    )
  ),
  constraint profiles_avatar_url_check check (
    avatar_url is null
    or (char_length(avatar_url) <= 2048 and avatar_url ~ '^https://[^[:space:][:cntrl:]]+$')
  )
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- Profile creation: a narrowly scoped, idempotent trigger.
-- SECURITY DEFINER is required because the trigger fires inside Supabase Auth's transaction
-- and must insert regardless of the (not yet existing) user's own privileges.
-- It does exactly one thing: insert an EMPTY profile row for the new user. It copies no
-- client-controlled metadata. Fixed search_path; every object is schema-qualified.
-- -----------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists meritmap_on_auth_user_created on auth.users;
create trigger meritmap_on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Backfill users that existed before this migration. Idempotent.
insert into public.profiles (id)
select u.id from auth.users u
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- Row Level Security and privileges.
-- Supabase grants ALL on new public tables to anon/authenticated by default, so those grants
-- are revoked first and only the minimum is granted back (column-level where possible).
--
-- FORCE ROW LEVEL SECURITY: applies RLS even to the table owner. The Supabase `postgres` role
-- has BYPASSRLS, so the SECURITY DEFINER helpers/triggers below (owned by it) still run; FORCE
-- protects against any other owner role. This is a documented, deliberate arrangement.
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (id, full_name, avatar_url) on table public.profiles to authenticated;
grant update (full_name, avatar_url) on table public.profiles to authenticated;
-- No DELETE grant: a profile is removed only by cascade when its auth user is deleted.

-- Users can see and change ONLY their own profile. `(select auth.uid())` is evaluated once per
-- statement (initPlan) rather than per row.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
