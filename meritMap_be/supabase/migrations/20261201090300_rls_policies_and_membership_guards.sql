-- =============================================================================
-- MeritMap Phase 8C, migration 4 of 5: grants, RLS policies and membership guard
--
-- Access model (ADR-002):
--   organizations         SELECT: active members only.   No INSERT/UPDATE/DELETE for clients
--                         (creation is only via public.create_organization, migration 5).
--   organization_members  SELECT: owner/admin see the whole roster; every other member sees
--                         only their own row. UPDATE/DELETE: owner/admin only, never on their
--                         own row, further constrained by the guard trigger below.
--                         No INSERT for clients: members are added only by
--                         create_organization (first owner) until the invitation phase.
--
-- There is no `USING (true)` policy anywhere and nothing is granted to anon.
--
-- Rollback considerations (DEVELOPMENT ONLY): drop the policies and the guard trigger/function
-- created here, then re-run the revokes from migration 2.
-- =============================================================================

-- ---- organizations ----------------------------------------------------------
grant select on table public.organizations to authenticated;

drop policy if exists organizations_select_member on public.organizations;
create policy organizations_select_member on public.organizations
  for select to authenticated
  using ((select private.is_active_member(id)));

-- ---- organization_members ---------------------------------------------------
grant select on table public.organization_members to authenticated;
-- Only role and status are changeable. organization_id / user_id / created_by are immutable.
grant update (role, status) on table public.organization_members to authenticated;
grant delete on table public.organization_members to authenticated;

drop policy if exists organization_members_select on public.organization_members;
create policy organization_members_select on public.organization_members
  for select to authenticated
  using (
    (select private.has_org_role(organization_id, array['owner', 'admin']))
    or (user_id = (select auth.uid()) and status = 'active')
  );

-- A manager can never modify their OWN membership row, so no one can raise (or lower) their
-- own role or status. Which target rows a manager may touch is refined by the guard trigger.
drop policy if exists organization_members_update_manager on public.organization_members;
create policy organization_members_update_manager on public.organization_members
  for update to authenticated
  using (
    (select private.has_org_role(organization_id, array['owner', 'admin']))
    and user_id <> (select auth.uid())
  )
  with check (
    (select private.has_org_role(organization_id, array['owner', 'admin']))
    and user_id <> (select auth.uid())
  );

drop policy if exists organization_members_delete_manager on public.organization_members;
create policy organization_members_delete_manager on public.organization_members
  for delete to authenticated
  using (
    (select private.has_org_role(organization_id, array['owner', 'admin']))
    and user_id <> (select auth.uid())
  );

-- ---- membership guard -------------------------------------------------------
-- RLS decides which rows a caller may touch; this trigger decides WHAT they may change.
--
-- SECURITY DEFINER is needed to (a) read the full membership list for the last-owner check
-- regardless of the caller's own RLS view, and (b) read auth.users to recognise a cascading
-- account deletion. Fixed search_path, schema-qualified, no EXECUTE for clients.
--
-- Rules:
--   1. organization_id and user_id never change.
--   2. Only an OWNER may grant, revoke, suspend or remove the owner role.
--      (An admin therefore cannot promote anyone, including themselves, to owner, nor touch owners.)
--   3. An organization always keeps at least one ACTIVE owner. Checked under a per-organization
--      advisory lock so two concurrent demotions cannot both succeed.
--   Rules 2 is skipped when there is no end-user identity (migrations, SQL editor, SECURITY
--   DEFINER server functions). Rule 3 always applies, except when the row is going away because its
--   organization or its auth user is being deleted (cascade).
create or replace function private.guard_organization_member_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_actor_role text;
begin
  if tg_op = 'UPDATE' then
    if new.organization_id is distinct from old.organization_id
       or new.user_id is distinct from old.user_id then
      raise exception 'membership organization and user are immutable'
        using errcode = '42501';
    end if;
    if new.role is not distinct from old.role and new.status is not distinct from old.status then
      return new;
    end if;
  elsif tg_op = 'DELETE' then
    -- Cascade from a deleted organization or a deleted auth user: nothing to protect.
    if not exists (select 1 from public.organizations o where o.id = old.organization_id)
       or not exists (select 1 from auth.users u where u.id = old.user_id) then
      return old;
    end if;
  end if;

  -- Rule 2: owner changes require an owner.
  if v_actor is not null
     and (old.role = 'owner' or (tg_op = 'UPDATE' and new.role = 'owner')) then
    v_actor_role := private.current_org_role(old.organization_id);
    if v_actor_role is distinct from 'owner' then
      raise exception 'only an owner can change owner memberships'
        using errcode = '42501';
    end if;
  end if;

  -- Rule 3: keep at least one active owner.
  if old.role = 'owner' and old.status = 'active'
     and (tg_op = 'DELETE' or new.role <> 'owner' or new.status <> 'active') then
    perform pg_advisory_xact_lock(pg_catalog.hashtextextended(old.organization_id::text, 0));
    if not exists (
      select 1
      from public.organization_members m
      where m.organization_id = old.organization_id
        and m.id <> old.id
        and m.role = 'owner'
        and m.status = 'active'
    ) then
      raise exception 'an organization must keep at least one active owner'
        using errcode = '23514';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function private.guard_organization_member_change() from public, anon, authenticated;

drop trigger if exists organization_members_guard on public.organization_members;
create trigger organization_members_guard
  before update or delete on public.organization_members
  for each row execute function private.guard_organization_member_change();
