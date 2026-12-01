-- =============================================================================
-- READ-ONLY pre-flight inspection. Run in the Supabase SQL Editor BEFORE applying migrations.
-- It only SELECTs from catalog views; it changes nothing and returns no secrets.
--
-- Expected result for a fresh project: every query below returns zero rows, except the
-- "extensions" query which lists installed extensions (informational).
-- If anything is returned, STOP and share the (non-secret) result so the migrations can be
-- adapted instead of overwriting existing objects.
-- =============================================================================

-- 1. Tables this phase will create must not exist yet.
select table_schema, table_name
from information_schema.tables
where (table_schema = 'public' and table_name in ('profiles', 'organizations', 'organization_members'))
   or table_schema = 'private';

-- 2. Functions this phase will create must not exist yet.
select n.nspname as schema, p.proname as name
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where (n.nspname = 'public' and p.proname = 'create_organization')
   or n.nspname = 'private';

-- 3. Triggers on auth.users (informational: a pre-existing profile trigger may duplicate ours).
select event_object_table as table_name, trigger_name, action_statement
from information_schema.triggers
where event_object_schema = 'auth' and event_object_table = 'users';

-- 4. Everything currently in the public schema (informational).
select table_name, table_type
from information_schema.tables
where table_schema = 'public'
order by table_name;

-- 5. Migrations already recorded by the Supabase CLI, if any (informational).
select to_regclass('supabase_migrations.schema_migrations') as migration_history_table;

-- 6. Extensions (informational).
select extname, extversion from pg_extension order by extname;
