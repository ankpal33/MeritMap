-- =============================================================================
-- MeritMap Phase 8C, migration 3 of 5: authorization helper functions (private schema)
--
-- Why SECURITY DEFINER: RLS policies on organization_members must ask "is the caller a member
-- of this organization?", which means reading organization_members. Doing that from inside its
-- own policy would recurse infinitely. A SECURITY DEFINER function reads the table with the
-- owner's rights (the owner bypasses RLS), which breaks the recursion.
--
-- Hardening applied to every function here:
--   * fixed `search_path = ''` and fully schema-qualified references (no search-path hijacking)
--   * identity comes ONLY from auth.uid(); no function takes a user id as a parameter, so a
--     caller cannot ask about anyone but themselves
--   * STABLE, read-only, return only a role string / boolean
--   * EXECUTE revoked from PUBLIC and anon; granted only to `authenticated`
--   * they live in the non-exposed `private` schema, so they are not callable over HTTP
--
-- Rollback considerations (DEVELOPMENT ONLY, after dropping the policies that use them):
--   drop function private.has_org_role(uuid, text[]);
--   drop function private.is_active_member(uuid);
--   drop function private.current_org_role(uuid);
-- =============================================================================

-- The caller's ACTIVE role in an organization, or NULL (not a member / suspended / anonymous).
create or replace function private.current_org_role(p_organization_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.organization_members as m
  where m.organization_id = p_organization_id
    and m.user_id = (select auth.uid())
    and m.status = 'active'
$$;

create or replace function private.is_active_member(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_org_role(p_organization_id) is not null
$$;

create or replace function private.has_org_role(p_organization_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_org_role(p_organization_id) = any (p_roles), false)
$$;

revoke all on function private.current_org_role(uuid) from public, anon;
revoke all on function private.is_active_member(uuid) from public, anon;
revoke all on function private.has_org_role(uuid, text[]) from public, anon;

grant execute on function private.current_org_role(uuid) to authenticated;
grant execute on function private.is_active_member(uuid) to authenticated;
grant execute on function private.has_org_role(uuid, text[]) to authenticated;
