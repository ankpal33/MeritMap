-- =============================================================================
-- Migration: 20261201100000_positions_and_criteria.sql
-- Description: MeritMap Phase 1 Positions and Position Criteria Schema,
--              RPC-Enforced Concurrency & Lifecycle, Field Constraints,
--              Least-Privilege Grants, and Row Level Security.
-- =============================================================================

-- =============================================================================
-- STEP 1: PRIVATE SCHEMA & VALIDATION HELPER
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- Pure PL/pgSQL Text Array Validator (Immutable, Parallel Safe, No Subqueries)
create or replace function private.validate_text_array(
  p_arr text[],
  p_max_items int,
  p_min_len int,
  p_max_len int,
  p_regex text default null
)
returns boolean
language plpgsql
immutable
parallel safe
set search_path = ''
as $$
declare
  v_elem text;
  v_count int := 0;
  v_seen text[] := array[]::text[];
begin
  if p_arr is null then
    return true;
  end if;

  v_count := cardinality(p_arr);
  if v_count > p_max_items then
    return false;
  end if;

  foreach v_elem in array p_arr loop
    if v_elem is null or length(trim(v_elem)) < p_min_len or length(v_elem) > p_max_len then
      return false;
    end if;

    if p_regex is not null and v_elem !~ p_regex then
      return false;
    end if;

    if v_elem = any(v_seen) then
      return false;
    end if;
    v_seen := array_append(v_seen, v_elem);
  end loop;

  return true;
end;
$$;

revoke all on function private.validate_text_array(text[], int, int, int, text) from public, anon, authenticated;
grant execute on function private.validate_text_array(text[], int, int, int, text) to authenticated;

-- =============================================================================
-- STEP 2: TABLE DEFINITIONS (Fail-Fast DDL)
-- =============================================================================

create table public.positions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  department text not null,
  employment_type text not null default 'Full-time',
  workplace_type text not null default 'Hybrid',
  location text not null default 'Remote',
  min_years_experience int not null default 0,
  max_years_experience int not null default 60,
  vacancies int not null default 1,
  hiring_manager_name text,
  description text,
  summary text,
  responsibilities text[] not null default array[]::text[],
  qualifications text[] not null default array[]::text[],
  preferred_qualifications text[] not null default array[]::text[],
  required_skills text[] not null default array[]::text[],
  preferred_skills text[] not null default array[]::text[],
  status text not null default 'draft',
  previous_status text,
  version int not null default 1,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  archived_at timestamptz,
  created_by uuid not null references auth.users(id),

  -- Composite key for tenant-safe foreign references
  constraint uq_positions_id_org unique (id, organization_id),

  -- Enums & Status
  constraint chk_positions_status
    check (status in ('draft', 'open', 'paused', 'closed', 'archived')),
  constraint chk_positions_previous_status
    check (previous_status is null or previous_status in ('draft', 'closed')),
  constraint chk_positions_employment_type
    check (employment_type in ('Full-time', 'Part-time', 'Contract', 'Internship')),
  constraint chk_positions_workplace_type
    check (workplace_type in ('On-site', 'Hybrid', 'Remote')),

  -- Numerical Ranges
  constraint chk_positions_experience_range
    check (min_years_experience >= 0 and max_years_experience <= 60 and min_years_experience <= max_years_experience),
  constraint chk_positions_vacancies
    check (vacancies >= 1),

  -- String Field Lengths
  constraint chk_positions_title_length
    check (length(trim(title)) between 1 and 200),
  constraint chk_positions_department_length
    check (length(trim(department)) between 1 and 100),
  constraint chk_positions_location_length
    check (length(trim(location)) between 1 and 200),
  constraint chk_positions_hiring_manager_name
    check (hiring_manager_name is null or length(trim(hiring_manager_name)) between 1 and 150),
  constraint chk_positions_summary_length
    check (summary is null or length(summary) <= 2000),
  constraint chk_positions_description_length
    check (description is null or length(description) <= 10000),

  -- Array Validation Checks (Max 50 items each)
  constraint chk_positions_responsibilities
    check (private.validate_text_array(responsibilities, 50, 1, 1000)),
  constraint chk_positions_qualifications
    check (private.validate_text_array(qualifications, 50, 1, 1000)),
  constraint chk_positions_preferred_qualifications
    check (private.validate_text_array(preferred_qualifications, 50, 1, 1000)),
  constraint chk_positions_required_skills
    check (private.validate_text_array(required_skills, 50, 1, 100)),
  constraint chk_positions_preferred_skills
    check (private.validate_text_array(preferred_skills, 50, 1, 100))
);

create table public.position_criteria (
  id uuid primary key default gen_random_uuid(),
  position_id uuid not null,
  organization_id uuid not null,
  name text not null,
  description text,
  weight int not null,
  category text not null default 'technical',
  evaluation_guide text,
  created_at timestamptz not null default clock_timestamp(),

  -- Tenant Integrity Composite Foreign Key
  constraint fk_position_criteria_parent
    foreign key (position_id, organization_id)
    references public.positions(id, organization_id)
    on delete cascade,

  constraint chk_position_criteria_category
    check (category in ('technical', 'behavioral', 'domain', 'leadership', 'custom')),
  constraint chk_position_criteria_name
    check (length(trim(name)) between 1 and 150),
  constraint chk_position_criteria_description
    check (description is null or length(description) <= 2000),
  constraint chk_position_criteria_evaluation_guide
    check (evaluation_guide is null or length(evaluation_guide) <= 3000),
  constraint chk_position_criteria_weight
    check (weight between 1 and 100)
);

-- =============================================================================
-- STEP 3: INDEXES & ROW LEVEL SECURITY ENFORCEMENT
-- =============================================================================

create index idx_positions_org_status on public.positions(organization_id, status);
create index idx_positions_updated_at on public.positions(updated_at desc);
create index idx_position_criteria_pos_id on public.position_criteria(position_id);
create index idx_position_criteria_org_id on public.position_criteria(organization_id);

alter table public.positions enable row level security;
alter table public.positions force row level security;

alter table public.position_criteria enable row level security;
alter table public.position_criteria force row level security;

-- =============================================================================
-- STEP 4: TRIGGER FUNCTIONS & TRIGGER BINDINGS
-- =============================================================================

-- 4.1 Trigger Function: Handle Position INSERT
create or replace function private.handle_position_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Unauthorized: Caller must be an authenticated user.'
      using errcode = '42501';
  end if;

  NEW.created_by := v_uid;
  NEW.status := 'draft';
  NEW.previous_status := null;
  NEW.version := 1;
  NEW.created_at := clock_timestamp();
  NEW.updated_at := clock_timestamp();
  NEW.archived_at := null;

  return NEW;
end;
$$;

-- 4.2 Trigger Function: Handle Position UPDATE System Fields
create or replace function private.handle_position_system_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  NEW.version := OLD.version + 1;
  NEW.updated_at := clock_timestamp();
  NEW.created_at := OLD.created_at;
  NEW.created_by := OLD.created_by;
  NEW.organization_id := OLD.organization_id;
  return NEW;
end;
$$;

create or replace trigger trg_00_positions_before_insert
  before insert on public.positions
  for each row
  execute function private.handle_position_insert();

create or replace trigger trg_00_positions_system_fields
  before update on public.positions
  for each row
  execute function private.handle_position_system_fields();

revoke all on function private.handle_position_insert() from public, anon, authenticated;
revoke all on function private.handle_position_system_fields() from public, anon, authenticated;

-- =============================================================================
-- STEP 5: MUTATION RPCs (SECURITY DEFINER)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 5.1 RPC: update_position
-- -----------------------------------------------------------------------------
create or replace function public.update_position(
  p_position_id uuid,
  p_expected_version int,
  p_patch jsonb
)
returns public.positions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_position public.positions%rowtype;
  v_user_role text;
  v_key text;
  v_elem jsonb;
  v_allowed_keys text[] := array[
    'title', 'department', 'employment_type', 'workplace_type', 'location',
    'min_years_experience', 'max_years_experience', 'vacancies',
    'hiring_manager_name', 'description', 'summary',
    'responsibilities', 'qualifications', 'preferred_qualifications',
    'required_skills', 'preferred_skills', 'status'
  ];
  v_new_title text;
  v_new_department text;
  v_new_emp_type text;
  v_new_work_type text;
  v_new_location text;
  v_new_min_exp int;
  v_new_max_exp int;
  v_new_vacancies int;
  v_new_hm_name text;
  v_new_description text;
  v_new_summary text;
  v_new_resp text[];
  v_new_qual text[];
  v_new_pref_qual text[];
  v_new_req_skills text[];
  v_new_pref_skills text[];
  v_new_status text;
  v_content_modified boolean := false;
  v_criteria_count int;
  v_weight_total int;
  v_patch_keys_count int := 0;
begin
  -- 1. Validate top-level parameters
  if p_position_id is null then
    raise exception 'Invalid position_id: Must not be null' using errcode = '22023';
  end if;

  if p_expected_version is null or p_expected_version < 1 then
    raise exception 'Invalid expected_version: Must be an integer >= 1 (got %)', p_expected_version
      using errcode = '22023';
  end if;

  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    raise exception 'Invalid patch: Must be a non-null JSON object' using errcode = '22023';
  end if;

  -- 2. Reject empty patch ({})
  select count(*) into v_patch_keys_count from jsonb_object_keys(p_patch);
  if v_patch_keys_count = 0 then
    raise exception 'Invalid patch: Patch object cannot be empty.' using errcode = '22023';
  end if;

  -- 3. Strict Field Name & Type Validation
  for v_key in select jsonb_object_keys(p_patch) loop
    if not (v_key = any(v_allowed_keys)) then
      raise exception 'Disallowed field in update patch: "%"', v_key using errcode = '22023';
    end if;

    case v_key
      when 'title', 'department', 'employment_type', 'workplace_type', 'location', 'status' then
        if jsonb_typeof(p_patch->v_key) <> 'string' then
          raise exception 'Field "%" must be a non-null string', v_key using errcode = '22023';
        end if;
      when 'hiring_manager_name', 'description', 'summary' then
        if jsonb_typeof(p_patch->v_key) not in ('string', 'null') then
          raise exception 'Field "%" must be a string or null', v_key using errcode = '22023';
        end if;
      when 'min_years_experience', 'max_years_experience', 'vacancies' then
        if jsonb_typeof(p_patch->v_key) <> 'number' or (p_patch->>v_key) !~ '^[0-9]+$' then
          raise exception 'Field "%" must be a positive integer', v_key using errcode = '22023';
        end if;
      when 'responsibilities', 'qualifications', 'preferred_qualifications', 'required_skills', 'preferred_skills' then
        if jsonb_typeof(p_patch->v_key) <> 'array' then
          raise exception 'Field "%" must be a JSON array of strings', v_key using errcode = '22023';
        end if;
        for v_elem in select * from jsonb_array_elements(p_patch->v_key) loop
          if jsonb_typeof(v_elem) <> 'string' then
            raise exception 'Array "%" contains non-string element: %', v_key, v_elem using errcode = '22023';
          end if;
        end loop;
    end case;
  end loop;

  -- 4. Lock parent row exclusively
  select *
    into v_position
    from public.positions
   where id = p_position_id
     for update;

  if not found then
    raise exception 'Position % not found.', p_position_id using errcode = 'P0002';
  end if;

  -- 5. Verify caller RBAC permissions
  v_user_role := private.current_org_role(v_position.organization_id);
  if v_user_role is null or v_user_role not in ('owner', 'admin', 'recruiter') then
    raise exception 'Unauthorized: Insufficient role % to modify position %', coalesce(v_user_role, 'none'), p_position_id
      using errcode = '42501';
  end if;

  -- 6. Optimistic Concurrency Check
  if v_position.version <> p_expected_version then
    raise exception 'Conflict: Position version mismatch (expected %, current %). Refresh and try again.', p_expected_version, v_position.version
      using errcode = '40001';
  end if;

  -- 7. Extract Values with Explicit Set-Returning Function Aliases
  v_new_title := case when p_patch ? 'title' then trim(p_patch->>'title') else v_position.title end;
  v_new_department := case when p_patch ? 'department' then trim(p_patch->>'department') else v_position.department end;
  v_new_emp_type := case when p_patch ? 'employment_type' then p_patch->>'employment_type' else v_position.employment_type end;
  v_new_work_type := case when p_patch ? 'workplace_type' then p_patch->>'workplace_type' else v_position.workplace_type end;
  v_new_location := case when p_patch ? 'location' then trim(p_patch->>'location') else v_position.location end;
  v_new_min_exp := case when p_patch ? 'min_years_experience' then (p_patch->>'min_years_experience')::int else v_position.min_years_experience end;
  v_new_max_exp := case when p_patch ? 'max_years_experience' then (p_patch->>'max_years_experience')::int else v_position.max_years_experience end;
  v_new_vacancies := case when p_patch ? 'vacancies' then (p_patch->>'vacancies')::int else v_position.vacancies end;
  v_new_hm_name := case when p_patch ? 'hiring_manager_name' then nullif(trim(p_patch->>'hiring_manager_name'), '') else v_position.hiring_manager_name end;
  v_new_description := case when p_patch ? 'description' then nullif(p_patch->>'description', '') else v_position.description end;
  v_new_summary := case when p_patch ? 'summary' then nullif(p_patch->>'summary', '') else v_position.summary end;

  v_new_resp := case
    when p_patch ? 'responsibilities' then
      (select coalesce(array_agg(trim(e.value::text)), array[]::text[])
         from jsonb_array_elements_text(p_patch->'responsibilities') as e(value))
    else v_position.responsibilities
  end;

  v_new_qual := case
    when p_patch ? 'qualifications' then
      (select coalesce(array_agg(trim(e.value::text)), array[]::text[])
         from jsonb_array_elements_text(p_patch->'qualifications') as e(value))
    else v_position.qualifications
  end;

  v_new_pref_qual := case
    when p_patch ? 'preferred_qualifications' then
      (select coalesce(array_agg(trim(e.value::text)), array[]::text[])
         from jsonb_array_elements_text(p_patch->'preferred_qualifications') as e(value))
    else v_position.preferred_qualifications
  end;

  v_new_req_skills := case
    when p_patch ? 'required_skills' then
      (select coalesce(array_agg(trim(e.value::text)), array[]::text[])
         from jsonb_array_elements_text(p_patch->'required_skills') as e(value))
    else v_position.required_skills
  end;

  v_new_pref_skills := case
    when p_patch ? 'preferred_skills' then
      (select coalesce(array_agg(trim(e.value::text)), array[]::text[])
         from jsonb_array_elements_text(p_patch->'preferred_skills') as e(value))
    else v_position.preferred_skills
  end;

  v_new_status := case when p_patch ? 'status' then p_patch->>'status' else v_position.status end;

  -- 8. Detect Content Modification
  v_content_modified := (
    v_new_title is distinct from v_position.title or
    v_new_department is distinct from v_position.department or
    v_new_emp_type is distinct from v_position.employment_type or
    v_new_work_type is distinct from v_position.workplace_type or
    v_new_location is distinct from v_position.location or
    v_new_min_exp is distinct from v_position.min_years_experience or
    v_new_max_exp is distinct from v_position.max_years_experience or
    v_new_vacancies is distinct from v_position.vacancies or
    v_new_hm_name is distinct from v_position.hiring_manager_name or
    v_new_description is distinct from v_position.description or
    v_new_summary is distinct from v_position.summary or
    v_new_resp is distinct from v_position.responsibilities or
    v_new_qual is distinct from v_position.qualifications or
    v_new_pref_qual is distinct from v_position.preferred_qualifications or
    v_new_req_skills is distinct from v_position.required_skills or
    v_new_pref_skills is distinct from v_position.preferred_skills
  );

  -- 9. Reject No-Op Updates (No changes made)
  if not v_content_modified and v_new_status = v_position.status then
    raise exception 'No-op update: Patch contains no modifications to existing values.' using errcode = '22000';
  end if;

  -- 10. Archive / Restore Lifecycle Isolation
  if v_position.status = 'archived' then
    if v_new_status = 'archived' then
      raise exception 'Cannot modify an archived position. Restore it to draft first.' using errcode = '22000';
    end if;

    if v_new_status <> 'draft' then
      raise exception 'Archived positions can only be restored to "draft" status (attempted "%").', v_new_status using errcode = '22000';
    end if;

    if v_content_modified then
      raise exception 'Restoring an archived position cannot be combined with content changes in the same request.' using errcode = '22000';
    end if;

    update public.positions
       set status = 'draft',
           archived_at = null,
           previous_status = null,
           updated_at = clock_timestamp()
     where id = p_position_id
    returning * into v_position;

    return v_position;
  end if;

  if v_new_status = 'archived' and v_position.status <> 'archived' then
    if v_position.status not in ('draft', 'closed') then
      raise exception 'Positions in "%" status cannot be archived directly. Open and paused positions must be closed first.', v_position.status
        using errcode = '22000';
    end if;

    if v_content_modified then
      raise exception 'Archiving a position cannot be combined with content changes in the same request.' using errcode = '22000';
    end if;

    update public.positions
       set status = 'archived',
           previous_status = v_position.status,
           archived_at = clock_timestamp(),
           updated_at = clock_timestamp()
     where id = p_position_id
    returning * into v_position;

    return v_position;
  end if;

  -- 11. Transition to 'open' Criteria Validation
  if v_new_status = 'open' and v_position.status <> 'open' then
    select count(*), coalesce(sum(weight), 0)
      into v_criteria_count, v_weight_total
      from public.position_criteria
     where position_id = p_position_id;

    if v_criteria_count = 0 then
      raise exception 'Cannot open position %: At least one evaluation criterion is required.', p_position_id using errcode = '22000';
    end if;

    if v_weight_total <> 100 then
      raise exception 'Cannot open position %: Criteria weights must sum to exactly 100%% (current sum: %)', p_position_id, v_weight_total
        using errcode = '22000';
    end if;
  end if;

  -- 12. Allowed State Transitions
  if v_position.status = 'draft' and v_new_status not in ('draft', 'open', 'archived') then
    raise exception 'Invalid transition from "draft" to "%".', v_new_status using errcode = '22000';
  elsif v_position.status = 'open' and v_new_status not in ('open', 'paused', 'closed') then
    raise exception 'Invalid transition from "open" to "%". Must pause or close first.', v_new_status using errcode = '22000';
  elsif v_position.status = 'paused' and v_new_status not in ('paused', 'open', 'closed') then
    raise exception 'Invalid transition from "paused" to "%". Must reopen or close.', v_new_status using errcode = '22000';
  elsif v_position.status = 'closed' and v_new_status not in ('closed', 'open', 'archived') then
    raise exception 'Invalid transition from "closed" to "%". Must reopen or archive.', v_new_status using errcode = '22000';
  end if;

  -- 13. Apply Validated Mutation Atomically
  update public.positions
     set title = v_new_title,
         department = v_new_department,
         employment_type = v_new_emp_type,
         workplace_type = v_new_work_type,
         location = v_new_location,
         min_years_experience = v_new_min_exp,
         max_years_experience = v_new_max_exp,
         vacancies = v_new_vacancies,
         hiring_manager_name = v_new_hm_name,
         description = v_new_description,
         summary = v_new_summary,
         responsibilities = v_new_resp,
         qualifications = v_new_qual,
         preferred_qualifications = v_new_pref_qual,
         required_skills = v_new_req_skills,
         preferred_skills = v_new_pref_skills,
         status = v_new_status,
         updated_at = clock_timestamp()
   where id = p_position_id
  returning * into v_position;

  return v_position;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5.2 RPC: replace_position_criteria
-- -----------------------------------------------------------------------------
create or replace function public.replace_position_criteria(
  p_position_id uuid,
  p_expected_version int,
  p_criteria jsonb
)
returns public.positions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_position public.positions%rowtype;
  v_item jsonb;
  v_crit_key text;
  v_allowed_crit_keys text[] := array['name', 'description', 'weight', 'category', 'evaluation_guide'];
  v_name text;
  v_desc text;
  v_category text;
  v_guide text;
  v_weight int;
  v_total_weight int := 0;
  v_count int := 0;
  v_user_role text;
  v_max_criteria int := 30;
begin
  if p_position_id is null then
    raise exception 'Invalid position_id: Must not be null' using errcode = '22023';
  end if;

  if p_expected_version is null or p_expected_version < 1 then
    raise exception 'Invalid expected_version: Must be an integer >= 1 (got %)', p_expected_version
      using errcode = '22023';
  end if;

  -- Lock parent row
  select *
    into v_position
    from public.positions
   where id = p_position_id
     for update;

  if not found then
    raise exception 'Position % not found.', p_position_id using errcode = 'P0002';
  end if;

  -- Verify caller RBAC
  v_user_role := private.current_org_role(v_position.organization_id);
  if v_user_role is null or v_user_role not in ('owner', 'admin', 'recruiter') then
    raise exception 'Unauthorized: Insufficient role % to modify criteria for position %', coalesce(v_user_role, 'none'), p_position_id
      using errcode = '42501';
  end if;

  -- Optimistic Concurrency Check
  if v_position.version <> p_expected_version then
    raise exception 'Conflict: Position version mismatch (expected %, current %). Refresh and try again.', p_expected_version, v_position.version
      using errcode = '40001';
  end if;

  -- Immutability on Archived Position
  if v_position.status = 'archived' then
    raise exception 'Cannot modify criteria for an archived position.' using errcode = '22000';
  end if;

  -- Pass 1: In-Memory Payload & Type Validation
  if p_criteria is not null then
    if jsonb_typeof(p_criteria) <> 'array' then
      raise exception 'Invalid payload: p_criteria must be a JSON array (got %)', jsonb_typeof(p_criteria)
        using errcode = '22023';
    end if;

    v_count := jsonb_array_length(p_criteria);
    if v_count > v_max_criteria then
      raise exception 'Criteria count exceeds maximum allowed limit of % (got %)', v_max_criteria, v_count
        using errcode = '22000';
    end if;

    for v_item in select * from jsonb_array_elements(p_criteria) loop
      if jsonb_typeof(v_item) <> 'object' then
        raise exception 'Invalid criterion element: Each element must be a JSON object' using errcode = '22023';
      end if;

      -- Strict key allowlist check
      for v_crit_key in select jsonb_object_keys(v_item) loop
        if not (v_crit_key = any(v_allowed_crit_keys)) then
          raise exception 'Disallowed field in criterion: "%"', v_crit_key using errcode = '22023';
        end if;
      end loop;

      -- Name validation (string, 1-150 chars)
      if (v_item->'name') is null or jsonb_typeof(v_item->'name') <> 'string' then
        raise exception 'Criterion "name" must be a non-null string' using errcode = '22023';
      end if;
      v_name := trim(v_item->>'name');
      if length(v_name) < 1 or length(v_name) > 150 then
        raise exception 'Criterion name length must be between 1 and 150 characters' using errcode = '22000';
      end if;

      -- Description validation (string or null, max 2000 chars)
      if (v_item ? 'description') and jsonb_typeof(v_item->'description') not in ('string', 'null') then
        raise exception 'Criterion "description" must be a string or null' using errcode = '22023';
      end if;
      v_desc := nullif(v_item->>'description', '');
      if v_desc is not null and length(v_desc) > 2000 then
        raise exception 'Criterion description cannot exceed 2000 characters' using errcode = '22000';
      end if;

      -- Evaluation guide validation (string or null, max 3000 chars)
      if (v_item ? 'evaluation_guide') and jsonb_typeof(v_item->'evaluation_guide') not in ('string', 'null') then
        raise exception 'Criterion "evaluation_guide" must be a string or null' using errcode = '22023';
      end if;
      v_guide := nullif(v_item->>'evaluation_guide', '');
      if v_guide is not null and length(v_guide) > 3000 then
        raise exception 'Criterion evaluation guide cannot exceed 3000 characters' using errcode = '22000';
      end if;

      -- Category validation (string, allowed values)
      if (v_item ? 'category') and jsonb_typeof(v_item->'category') <> 'string' then
        raise exception 'Criterion "category" must be a string' using errcode = '22023';
      end if;
      v_category := coalesce(v_item->>'category', 'technical');
      if v_category not in ('technical', 'behavioral', 'domain', 'leadership', 'custom') then
        raise exception 'Invalid category "%". Allowed categories: technical, behavioral, domain, leadership, custom', v_category
          using errcode = '22000';
      end if;

      -- Weight validation (number, integer 1-100)
      if (v_item->'weight') is null or jsonb_typeof(v_item->'weight') <> 'number' or (v_item->>'weight') !~ '^[0-9]+$' then
        raise exception 'Criterion "weight" must be a positive integer between 1 and 100' using errcode = '22023';
      end if;

      v_weight := (v_item->>'weight')::int;
      if v_weight < 1 or v_weight > 100 then
        raise exception 'Criterion weight must be between 1 and 100 (got %)', v_weight using errcode = '22000';
      end if;

      v_total_weight := v_total_weight + v_weight;
    end loop;
  end if;

  -- Open Position Invariant Check
  if v_position.status = 'open' then
    if v_count = 0 then
      raise exception 'Open position % must retain at least one evaluation criterion.', p_position_id using errcode = '22000';
    end if;
    if v_total_weight <> 100 then
      raise exception 'Open position criteria weights must sum to exactly 100%% (current sum: %)', v_total_weight using errcode = '22000';
    end if;
  end if;

  -- Pass 2: Apply Mutations Atomically
  delete from public.position_criteria where position_id = p_position_id;

  if p_criteria is not null and v_count > 0 then
    for v_item in select * from jsonb_array_elements(p_criteria) loop
      insert into public.position_criteria (
        position_id,
        organization_id,
        name,
        description,
        weight,
        category,
        evaluation_guide
      ) values (
        p_position_id,
        v_position.organization_id,
        trim(v_item->>'name'),
        nullif(v_item->>'description', ''),
        (v_item->>'weight')::int,
        coalesce(v_item->>'category', 'technical'),
        nullif(v_item->>'evaluation_guide', '')
      );
    end loop;
  end if;

  -- Single Parent Version Bump
  update public.positions
     set updated_at = clock_timestamp()
   where id = p_position_id
  returning * into v_position;

  return v_position;
end;
$$;

revoke all on function public.update_position(uuid, int, jsonb) from public, anon, authenticated;
grant execute on function public.update_position(uuid, int, jsonb) to authenticated;

revoke all on function public.replace_position_criteria(uuid, int, jsonb) from public, anon, authenticated;
grant execute on function public.replace_position_criteria(uuid, int, jsonb) to authenticated;

-- =============================================================================
-- STEP 6: EXPLICIT PRIVILEGE REVOCATIONS & LEAST-PRIVILEGE GRANTS
-- =============================================================================

-- Revoke all table-level privileges from public, anon, and authenticated
revoke all on table public.positions from public, anon, authenticated;
revoke all on table public.position_criteria from public, anon, authenticated;

-- Grant SELECT only to authenticated
grant select on table public.positions to authenticated;
grant select on table public.position_criteria to authenticated;

-- Column-level INSERT grants on positions (draft creation only; system-managed excluded)
grant insert (
  organization_id,
  title,
  department,
  employment_type,
  workplace_type,
  location,
  min_years_experience,
  max_years_experience,
  vacancies,
  hiring_manager_name,
  description,
  summary,
  responsibilities,
  qualifications,
  preferred_qualifications,
  required_skills,
  preferred_skills
) on table public.positions to authenticated;

-- NO direct UPDATE on public.positions granted to authenticated (All updates use update_position RPC)
-- NO direct INSERT, UPDATE, or DELETE on public.position_criteria granted to authenticated (All use replace_position_criteria RPC)

-- =============================================================================
-- STEP 7: ROW LEVEL SECURITY POLICIES
-- =============================================================================

create policy "positions_select_policy"
  on public.positions for select to authenticated
  using (
    private.has_org_role(organization_id, array['owner', 'admin', 'recruiter'])
    or
    (
      private.has_org_role(organization_id, array['viewer'])
      and status <> 'draft'
    )
  );

create policy "positions_insert_policy"
  on public.positions for insert to authenticated
  with check (private.has_org_role(organization_id, array['owner', 'admin', 'recruiter']));

create policy "criteria_select_policy"
  on public.position_criteria for select to authenticated
  using (
    exists (
      select 1
        from public.positions p
       where p.id = position_criteria.position_id
         and p.organization_id = position_criteria.organization_id
         and (
           private.has_org_role(p.organization_id, array['owner', 'admin', 'recruiter'])
           or
           (
             private.has_org_role(p.organization_id, array['viewer'])
             and p.status <> 'draft'
           )
         )
    )
  );
