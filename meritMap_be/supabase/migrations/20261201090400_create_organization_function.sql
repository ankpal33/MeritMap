-- =============================================================================
-- MeritMap Phase 8C, migration 5 of 5: atomic organization creation
--
-- public.create_organization(p_name, p_slug) creates an organization AND its first owner
-- membership in ONE function call, i.e. one transaction: both rows commit or neither does.
--
-- Why SECURITY DEFINER: clients have no INSERT privilege on organizations or
-- organization_members (that is what stops a user from inserting themselves into someone
-- else's organization). This function is the single, audited way to create an organization.
--
-- Safety properties:
--   * identity is auth.uid(); there is NO user-id parameter, so an owner id cannot be supplied
--   * anonymous callers are rejected (errcode 28000)
--   * input is validated again here (the API validates first; the database never trusts it)
--   * fixed search_path = '', every object schema-qualified
--   * EXECUTE revoked from PUBLIC and anon (Supabase would otherwise grant anon by default)
--   * does not use or require the service-role key
--
-- Note: slug uniqueness is global, so a conflicting slug reveals that the slug is taken
-- (SQLSTATE 23505). This is unavoidable for a unique, human-readable identifier.
--
-- Rollback considerations (DEVELOPMENT ONLY):
--   drop function public.create_organization(text, text);
-- =============================================================================

create or replace function public.create_organization(p_name text, p_slug text)
returns public.organizations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := pg_catalog.btrim(p_name);
  v_org public.organizations;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  if v_name is null
     or pg_catalog.char_length(v_name) not between 2 and 100
     or v_name ~ '[[:cntrl:]]' then
    raise exception 'invalid organization name' using errcode = '22023';
  end if;

  if p_slug is null
     or pg_catalog.char_length(p_slug) not between 3 and 50
     or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'invalid organization slug' using errcode = '22023';
  end if;

  insert into public.organizations (name, slug, created_by)
  values (v_name, p_slug, v_uid)
  returning * into v_org;

  insert into public.organization_members (organization_id, user_id, role, status)
  values (v_org.id, v_uid, 'owner', 'active');

  return v_org;
end;
$$;

revoke all on function public.create_organization(text, text) from public, anon;
grant execute on function public.create_organization(text, text) to authenticated;
