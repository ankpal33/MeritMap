# Supabase: migrations and pre-flight

Everything database-related for MeritMap lives here. Nothing in this folder has been applied to any
remote project by the assistant; applying it is a manual, explicitly authorized step (below).

```text
supabase/
├── preflight/00_inspect_existing_schema.sql   READ-ONLY inspection. Run this first.
└── migrations/                                Forward-only, applied in filename order.
    ├── 20261201090000_profiles.sql
    ├── 20261201090100_organizations_and_members.sql
    ├── 20261201090200_authorization_helpers.sql
    ├── 20261201090300_rls_policies_and_membership_guards.sql
    └── 20261201090400_create_organization_function.sql
```

## Applying the migrations (manual, SQL Editor)

No Supabase CLI is installed here, and the assistant has no credentials, so the project has **not**
been inspected or modified. Use a **development** project first.

1. **Verify the project.** In the dashboard, confirm the project reference (the `<ref>` in
   `https://<ref>.supabase.co`) is the development project you intend to change. Do not run these
   against production data.
2. **Run the pre-flight.** Paste `preflight/00_inspect_existing_schema.sql` into the SQL Editor and
   run it. It only reads catalogs. On a fresh project queries 1 and 2 return **zero rows**. If they
   return anything, stop and share the (non-secret) output: the migrations will be adapted rather
   than overwriting existing objects.
3. **Apply the five files in order**, one at a time, each as a separate SQL Editor run. They are not
   wrapped in an explicit transaction, so run each file as a single execution. A failure part-way
   through a file leaves earlier statements applied; the files create objects without
   `IF NOT EXISTS`, so a rerun fails loudly instead of silently overwriting. If that happens, share
   the error rather than editing by hand.
4. **Expose nothing extra.** Do **not** add the `private` schema to the "Exposed schemas" list in
   Project Settings > API. It must stay unreachable over HTTP.
5. **Confirm.** Table Editor should show `profiles`, `organizations`, `organization_members`, each
   with RLS enabled. Do not disable RLS to "make a query work".

## Why these migrations are safe to review

- **No `using (true)`**, no grants to `anon`, no `disable row level security`, no `drop table`.
  `tests/rls.integration.test.ts` fails if any of these appear.
- **`SECURITY DEFINER` functions** (6): all set `search_path = ''`, schema-qualify every object,
  revoke `EXECUTE` from `PUBLIC`/`anon`, and take no user-id parameter. The helpers live in the
  non-exposed `private` schema. `public.create_organization` is the only one callable over HTTP, and
  only by `authenticated`.
- **`FORCE ROW LEVEL SECURITY`** is on every table. Supabase's `postgres` role has `BYPASSRLS`, so
  the definer functions still work; FORCE protects against any other owning role. Deliberate and
  documented in the migration comments.
- **The service-role key is not used by this phase** and the backend rejects it at startup.

## Rollback

Forward-only by design; nothing drops data automatically. Each migration lists its manual
development-only rollback in its header comment. Never run those against production data without a
verified backup.

## Ordering rule for future migrations

New migrations get a later timestamp and are never edited after being applied anywhere. Group a
table, its grants, its RLS policies, its triggers and its tests in the **same** migration so a table
is never visible without its policies.
