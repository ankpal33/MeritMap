-- =============================================================================
-- MeritMap Phase 8C, migration 2 of 5: organizations and organization_members (tables only)
--
-- Forward-only. Fails loudly if either table already exists (no silent overwrite).
-- Policies and grants are added in migration 4, after the helper functions exist (migration 3).
-- Until then both tables are locked down: RLS is enabled and nothing is granted.
--
-- Rollback considerations (documented, intentionally NOT automated), DEVELOPMENT ONLY:
--   drop table public.organization_members; drop table public.organizations;
-- =============================================================================

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  -- Kept (set null) if the creating user is later deleted, so the organization is not lost.
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organizations_slug_key unique (slug),
  constraint organizations_name_check check (
    name = btrim(name) and char_length(name) between 2 and 100 and name !~ '[[:cntrl:]]'
  ),
  constraint organizations_slug_check check (
    char_length(slug) between 3 and 50 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  )
);

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function private.set_updated_at();

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One membership per user per organization. Also serves organization_id lookups.
  constraint organization_members_org_user_key unique (organization_id, user_id),
  constraint organization_members_role_check check (
    role in ('owner', 'admin', 'recruiter', 'interviewer', 'viewer')
  ),
  constraint organization_members_status_check check (status in ('active', 'suspended'))
);

-- "Which organizations does this user belong to?" (the main authorization lookup).
create index organization_members_user_id_idx
  on public.organization_members (user_id, status);

create trigger organization_members_set_updated_at
  before update on public.organization_members
  for each row execute function private.set_updated_at();

-- Lock both tables down immediately. Grants and policies follow in migration 4.
alter table public.organizations enable row level security;
alter table public.organizations force row level security;
alter table public.organization_members enable row level security;
alter table public.organization_members force row level security;

revoke all on table public.organizations from public, anon, authenticated;
revoke all on table public.organization_members from public, anon, authenticated;
