import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { IDS, addUser, as, createDatabase, migratedDatabase, sqlState } from './support/pg.js';

/**
 * REAL database tests: the actual migration files run in PostgreSQL (PGlite) with RLS enforced
 * through the `authenticated` and `anon` roles. These verify OUR policies, grants, triggers and
 * functions. They do not verify Supabase-platform behaviour (Auth, PostgREST, JWT handling).
 */
let db: PGlite;
let orgA: string; // alice = owner, bob = admin, carol = recruiter, dave = interviewer, erin = viewer
let orgB: string; // mallory = owner

const rows = async <T>(sql: string, params: unknown[] = []): Promise<T[]> =>
  (await db.query<T>(sql, params)).rows;

const createOrg = async (user: string, name: string, slug: string): Promise<string> => {
  const created = await as(db, { userId: user }, () =>
    rows<{ id: string }>('select id from public.create_organization($1, $2)', [name, slug]),
  );
  return created[0]?.id ?? '';
};

const addMember = (org: string, user: string, role: string, status = 'active') =>
  db.query(
    'insert into public.organization_members (organization_id, user_id, role, status) values ($1,$2,$3,$4)',
    [org, user, role, status],
  );

beforeAll(async () => {
  db = await migratedDatabase();
  for (const [name, id] of Object.entries(IDS)) {
    await addUser(db, id, `${name}@example.test`);
  }
  orgA = await createOrg(IDS.alice, 'Acme Corp', 'acme');
  orgB = await createOrg(IDS.mallory, 'Other Org', 'other-org');
  // Memberships for other roles are seeded as the administrative owner, because clients (by
  // design) have no INSERT privilege on organization_members.
  await addMember(orgA, IDS.bob, 'admin');
  await addMember(orgA, IDS.carol, 'recruiter');
  await addMember(orgA, IDS.dave, 'interviewer');
  await addMember(orgA, IDS.erin, 'viewer');
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('schema posture', () => {
  it('enables AND forces RLS on every tenant table', async () => {
    const tables = await rows<{
      relname: string;
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
    }>(
      `select c.relname, c.relrowsecurity, c.relforcerowsecurity
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' order by c.relname`,
    );
    expect(tables.map((t) => t.relname)).toEqual([
      'organization_members',
      'organizations',
      'position_criteria',
      'positions',
      'profiles',
    ]);
    for (const table of tables) {
      expect(table.relrowsecurity, `${table.relname} RLS enabled`).toBe(true);
      expect(table.relforcerowsecurity, `${table.relname} RLS forced`).toBe(true);
    }
  });

  it('has no permissive USING (true) policy', async () => {
    const policies = await rows<{
      tablename: string;
      policyname: string;
      qual: string | null;
      with_check: string | null;
    }>(
      `select tablename, policyname, qual, with_check from pg_policies where schemaname = 'public'`,
    );
    expect(policies.length).toBeGreaterThan(0);
    for (const policy of policies) {
      for (const expression of [policy.qual, policy.with_check]) {
        expect(expression?.trim() ?? 'x', policy.policyname).not.toBe('true');
      }
    }
  });

  it('grants the anon role no privileges on any tenant table', async () => {
    const grants = await rows<{ table_name: string }>(
      `select table_name from information_schema.role_table_grants
       where grantee = 'anon' and table_schema = 'public'`,
    );
    expect(grants).toEqual([]);
  });

  it('does not let authenticated users insert organizations or memberships directly', async () => {
    const grants = await rows<{ table_name: string; privilege_type: string }>(
      `select table_name, privilege_type from information_schema.role_table_grants
       where grantee = 'authenticated' and table_schema = 'public'
         and table_name in ('organizations', 'organization_members')
         and privilege_type in ('INSERT', 'TRUNCATE', 'REFERENCES', 'TRIGGER')`,
    );
    expect(grants).toEqual([]);
  });

  it('restricts SECURITY DEFINER functions: fixed search_path and no PUBLIC/anon execute', async () => {
    const functions = await rows<{
      schema: string;
      name: string;
      config: string[] | null;
      anon: boolean;
      public_exec: boolean;
    }>(
      `select n.nspname as schema, p.proname as name, p.proconfig as config,
              has_function_privilege('anon', p.oid, 'execute') as anon,
              (select bool_or(a.grantee = 0) from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                where a.privilege_type = 'EXECUTE') as public_exec
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where p.prosecdef and n.nspname in ('public', 'private')`,
    );
    expect(functions.map((f) => f.name).sort()).toEqual([
      'create_organization',
      'current_org_role',
      'guard_organization_member_change',
      'handle_new_user',
      'handle_position_insert',
      'handle_position_system_fields',
      'has_org_role',
      'is_active_member',
      'replace_position_criteria',
      'update_position',
    ]);
    for (const fn of functions) {
      expect(fn.config, `${fn.name} search_path`).toContain('search_path=""');
      expect(fn.anon, `${fn.name} anon execute`).toBe(false);
      expect(fn.public_exec, `${fn.name} PUBLIC execute`).toBeFalsy();
    }
  });
});

describe('anonymous access', () => {
  it.each(['public.profiles', 'public.organizations', 'public.organization_members'])(
    'cannot read %s',
    async (table) => {
      const state = await sqlState(() => as(db, 'anon', () => db.query(`select * from ${table}`)));
      expect(state).toBe('42501');
    },
  );

  it('cannot create an organization', async () => {
    const state = await sqlState(() =>
      as(db, 'anon', () =>
        db.query(`select * from public.create_organization('Anon Org', 'anon-org')`),
      ),
    );
    expect(state).toBe('42501');
  });

  it('cannot call the private helper functions', async () => {
    const state = await sqlState(() =>
      as(db, 'anon', () => db.query('select private.current_org_role($1)', [orgA])),
    );
    expect(state).toBe('42501');
  });
});

describe('profiles', () => {
  it('creates a profile automatically when an auth user is created (and is idempotent)', async () => {
    const found = await rows<{ id: string }>('select id from public.profiles order by id');
    expect(found.map((p) => p.id)).toEqual(Object.values(IDS).sort());
    // The trigger body is idempotent: re-running the same insert must not fail or duplicate.
    await db.query(`insert into public.profiles (id) values ($1) on conflict (id) do nothing`, [
      IDS.alice,
    ]);
    expect((await rows('select 1 from public.profiles where id = $1', [IDS.alice])).length).toBe(1);
  });

  it('lets a user read only their own profile', async () => {
    const seen = await as(db, { userId: IDS.alice }, () =>
      rows<{ id: string }>('select id from public.profiles'),
    );
    expect(seen.map((p) => p.id)).toEqual([IDS.alice]);
  });

  it('lets a user update their own permitted fields', async () => {
    const updated = await as(db, { userId: IDS.alice }, () =>
      rows<{ full_name: string }>(
        `update public.profiles set full_name = 'Alice A' where id = $1 returning full_name`,
        [IDS.alice],
      ),
    );
    expect(updated).toEqual([{ full_name: 'Alice A' }]);
  });

  it("cannot update another user's profile (no row is affected)", async () => {
    const updated = await as(db, { userId: IDS.mallory }, () =>
      rows(`update public.profiles set full_name = 'Pwned' where id = $1 returning id`, [
        IDS.alice,
      ]),
    );
    expect(updated).toEqual([]);
    const [alice] = await rows<{ full_name: string }>(
      'select full_name from public.profiles where id = $1',
      [IDS.alice],
    );
    expect(alice?.full_name).toBe('Alice A');
  });

  it('cannot change the profile id (column privilege)', async () => {
    const state = await sqlState(() =>
      as(db, { userId: IDS.alice }, () =>
        db.query(`update public.profiles set id = $2 where id = $1`, [IDS.alice, IDS.mallory]),
      ),
    );
    expect(state).toBe('42501');
  });

  it("cannot insert a profile for someone else's id", async () => {
    const ghost = '99999999-9999-4999-8999-999999999999';
    const state = await sqlState(() =>
      as(db, { userId: IDS.alice }, () =>
        db.query(`insert into public.profiles (id) values ($1)`, [ghost]),
      ),
    );
    expect(state).toBe('42501');
  });

  it('cannot delete a profile', async () => {
    const state = await sqlState(() =>
      as(db, { userId: IDS.alice }, () =>
        db.query('delete from public.profiles where id = $1', [IDS.alice]),
      ),
    );
    expect(state).toBe('42501');
  });

  it('rejects invalid profile values at the database', async () => {
    for (const sql of [
      `update public.profiles set full_name = '' where id = $1`,
      `update public.profiles set full_name = ' padded ' where id = $1`,
      `update public.profiles set avatar_url = 'javascript:alert(1)' where id = $1`,
      `update public.profiles set avatar_url = 'http://insecure.example/a.png' where id = $1`,
    ]) {
      expect(
        await sqlState(() => as(db, { userId: IDS.alice }, () => db.query(sql, [IDS.alice]))),
        sql,
      ).toBe('23514');
    }
  });
});

describe('organization creation', () => {
  it('assigns the verified creator as the active owner, atomically', async () => {
    const members = await rows<{ user_id: string; role: string; status: string }>(
      'select user_id, role, status from public.organization_members where organization_id = $1 and role = $2',
      [orgA, 'owner'],
    );
    expect(members).toEqual([{ user_id: IDS.alice, role: 'owner', status: 'active' }]);
    const [org] = await rows<{ created_by: string; slug: string }>(
      'select created_by, slug from public.organizations where id = $1',
      [orgA],
    );
    expect(org).toEqual({ created_by: IDS.alice, slug: 'acme' });
  });

  it('has no owner/user parameter, so an owner id cannot be supplied', async () => {
    const [fn] = await rows<{ args: string }>(
      `select pg_get_function_arguments(p.oid) as args from pg_proc p
       join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname = 'create_organization'`,
    );
    expect(fn?.args).toBe('p_name text, p_slug text');
  });

  it.each([
    ['empty name', '', 'valid-slug'],
    ['one-character name', 'A', 'valid-slug'],
    ['control character in name', 'Bad\nName', 'valid-slug'],
    ['uppercase slug', 'Valid Name', 'Bad-Slug'],
    ['slug with spaces', 'Valid Name', 'bad slug'],
    ['slug too short', 'Valid Name', 'ab'],
    ['slug with leading hyphen', 'Valid Name', '-bad'],
    ['slug with double hyphen', 'Valid Name', 'bad--slug'],
  ])('rejects %s without creating anything', async (_label, name, slug) => {
    const before = await rows<{ n: number }>('select count(*)::int as n from public.organizations');
    const state = await sqlState(() =>
      as(db, { userId: IDS.carol }, () =>
        db.query('select * from public.create_organization($1, $2)', [name, slug]),
      ),
    );
    expect(state).toBe('22023');
    expect(
      await rows<{ n: number }>('select count(*)::int as n from public.organizations'),
    ).toEqual(before);
  });

  it('rejects a duplicate slug with 23505 and leaves no partial rows', async () => {
    const before = await rows<{ n: number }>(
      'select count(*)::int as n from public.organization_members',
    );
    const state = await sqlState(() =>
      as(db, { userId: IDS.carol }, () =>
        db.query(`select * from public.create_organization('Copy', 'acme')`),
      ),
    );
    expect(state).toBe('23505');
    expect(
      await rows<{ n: number }>('select count(*)::int as n from public.organization_members'),
    ).toEqual(before);
  });

  it('rolls back the organization if the owner membership cannot be created (no ownerless org)', async () => {
    // Force the SECOND insert inside the function to fail, with the first already executed.
    await db.exec(`
      create function public.test_fail_member_insert() returns trigger language plpgsql as $$
      begin raise exception 'forced failure' using errcode = 'P0001'; end $$;
      create trigger test_fail_member_insert before insert on public.organization_members
        for each row execute function public.test_fail_member_insert();
    `);
    try {
      const state = await sqlState(() =>
        as(db, { userId: IDS.carol }, () =>
          db.query(`select * from public.create_organization('Doomed Org', 'doomed-org')`),
        ),
      );
      expect(state).toBe('P0001');
      expect(
        await rows('select 1 from public.organizations where slug = $1', ['doomed-org']),
      ).toEqual([]);
    } finally {
      await db.exec(`
        drop trigger test_fail_member_insert on public.organization_members;
        drop function public.test_fail_member_insert();
      `);
    }
  });

  it('has no organization without an active owner anywhere', async () => {
    const ownerless = await rows(
      `select o.id from public.organizations o
       where not exists (select 1 from public.organization_members m
                         where m.organization_id = o.id and m.role = 'owner' and m.status = 'active')`,
    );
    expect(ownerless).toEqual([]);
  });
});

describe('tenant isolation: organizations', () => {
  it('lists only the organizations the user actively belongs to', async () => {
    const mine = await as(db, { userId: IDS.alice }, () =>
      rows<{ id: string }>('select id from public.organizations'),
    );
    expect(mine.map((o) => o.id)).toEqual([orgA]);
    const theirs = await as(db, { userId: IDS.mallory }, () =>
      rows<{ id: string }>('select id from public.organizations'),
    );
    expect(theirs.map((o) => o.id)).toEqual([orgB]);
  });

  it('does not reveal an organization to a non-member who guesses its UUID', async () => {
    const seen = await as(db, { userId: IDS.mallory }, () =>
      rows('select id from public.organizations where id = $1', [orgA]),
    );
    expect(seen).toEqual([]);
  });

  it('shows nothing to a signed-in user with no memberships', async () => {
    const stranger = '77777777-7777-4777-8777-777777777777';
    await addUser(db, stranger, 'stranger@example.test');
    const seen = await as(db, { userId: stranger }, () =>
      rows('select id from public.organizations'),
    );
    expect(seen).toEqual([]);
  });

  it('hides an organization from a suspended member', async () => {
    const suspended = '88888888-8888-4888-8888-888888888888';
    await addUser(db, suspended, 'suspended@example.test');
    await addMember(orgA, suspended, 'recruiter', 'suspended');
    expect(
      await as(db, { userId: suspended }, () => rows('select id from public.organizations')),
    ).toEqual([]);
    expect(
      await as(db, { userId: suspended }, () => rows('select id from public.organization_members')),
    ).toEqual([]);
  });

  it.each([
    ['insert', `insert into public.organizations (name, slug) values ('Hack', 'hack-org')`],
    ['update', `update public.organizations set name = 'Renamed' where true`],
    ['delete', `delete from public.organizations where true`],
  ])('cannot %s organizations directly, even as an owner', async (_op, sql) => {
    expect(await sqlState(() => as(db, { userId: IDS.alice }, () => db.query(sql)))).toBe('42501');
  });
});

describe('tenant isolation: memberships', () => {
  it('lets an owner/admin see the whole roster of their own organization only', async () => {
    for (const user of [IDS.alice, IDS.bob]) {
      const roster = await as(db, { userId: user }, () =>
        rows<{ organization_id: string }>(
          'select organization_id from public.organization_members',
        ),
      );
      expect(roster.length).toBeGreaterThanOrEqual(5);
      expect(new Set(roster.map((m) => m.organization_id))).toEqual(new Set([orgA]));
    }
  });

  it.each([
    ['recruiter', IDS.carol],
    ['interviewer', IDS.dave],
    ['viewer', IDS.erin],
  ])('lets a %s see only their own membership row', async (_role, user) => {
    const seen = await as(db, { userId: user }, () =>
      rows<{ user_id: string }>('select user_id from public.organization_members'),
    );
    expect(seen.map((m) => m.user_id)).toEqual([user]);
  });

  it("does not expose another organization's members to a non-member", async () => {
    const seen = await as(db, { userId: IDS.mallory }, () =>
      rows('select * from public.organization_members where organization_id = $1', [orgA]),
    );
    expect(seen).toEqual([]);
  });

  it('does not let any client insert memberships (no self-enrolment, no forged owner)', async () => {
    for (const user of [IDS.alice, IDS.mallory]) {
      const state = await sqlState(() =>
        as(db, { userId: user }, () =>
          db.query(
            `insert into public.organization_members (organization_id, user_id, role) values ($1, $2, 'owner')`,
            [orgA, user],
          ),
        ),
      );
      expect(state).toBe('42501');
    }
  });
});

describe('role management', () => {
  const roleOf = async (org: string, user: string): Promise<string | undefined> =>
    (
      await rows<{ role: string }>(
        'select role from public.organization_members where organization_id = $1 and user_id = $2',
        [org, user],
      )
    )[0]?.role;

  const setRole = (actor: string, org: string, target: string, role: string) =>
    as(db, { userId: actor }, () =>
      rows<{ id: string }>(
        'update public.organization_members set role = $3 where organization_id = $1 and user_id = $2 returning id',
        [org, target, role],
      ),
    );

  it.each([
    ['viewer', IDS.erin],
    ['interviewer', IDS.dave],
    ['recruiter', IDS.carol],
  ])('does not let a %s change anyone’s role (no row is affected)', async (_role, actor) => {
    expect(await setRole(actor, orgA, IDS.erin, 'admin')).toEqual([]);
    expect(await roleOf(orgA, IDS.erin)).toBe('viewer');
  });

  it('does not let a recruiter promote themselves to admin or owner', async () => {
    for (const target of ['admin', 'owner']) {
      expect(await setRole(IDS.carol, orgA, IDS.carol, target)).toEqual([]);
    }
    expect(await roleOf(orgA, IDS.carol)).toBe('recruiter');
  });

  it('does not let an admin change their own role', async () => {
    expect(await setRole(IDS.bob, orgA, IDS.bob, 'owner')).toEqual([]);
    expect(await roleOf(orgA, IDS.bob)).toBe('admin');
  });

  it('does not let an owner change their own role', async () => {
    expect(await setRole(IDS.alice, orgA, IDS.alice, 'viewer')).toEqual([]);
    expect(await roleOf(orgA, IDS.alice)).toBe('owner');
  });

  it('does not let an admin make someone else an owner', async () => {
    const state = await sqlState(() => setRole(IDS.bob, orgA, IDS.carol, 'owner'));
    expect(state).toBe('42501');
    expect(await roleOf(orgA, IDS.carol)).toBe('recruiter');
  });

  it('does not let an admin demote or remove an owner', async () => {
    expect(await sqlState(() => setRole(IDS.bob, orgA, IDS.alice, 'viewer'))).toBe('42501');
    const state = await sqlState(() =>
      as(db, { userId: IDS.bob }, () =>
        db.query(
          'delete from public.organization_members where organization_id = $1 and user_id = $2',
          [orgA, IDS.alice],
        ),
      ),
    );
    expect(state).toBe('42501');
    expect(await roleOf(orgA, IDS.alice)).toBe('owner');
  });

  it('lets an admin manage non-owner roles', async () => {
    expect((await setRole(IDS.bob, orgA, IDS.erin, 'recruiter')).length).toBe(1);
    expect(await roleOf(orgA, IDS.erin)).toBe('recruiter');
    expect((await setRole(IDS.bob, orgA, IDS.erin, 'viewer')).length).toBe(1);
    expect(await roleOf(orgA, IDS.erin)).toBe('viewer');
  });

  it("cannot change another organization's members, even as its owner", async () => {
    expect(await setRole(IDS.mallory, orgA, IDS.erin, 'admin')).toEqual([]);
    expect(await setRole(IDS.alice, orgB, IDS.mallory, 'viewer')).toEqual([]);
  });

  it('rejects unknown roles and statuses', async () => {
    const roleState = await sqlState(() => setRole(IDS.alice, orgA, IDS.erin, 'superuser'));
    expect(roleState).toBe('23514');
    const statusState = await sqlState(() =>
      as(db, { userId: IDS.alice }, () =>
        db.query(`update public.organization_members set status = 'banned' where user_id = $1`, [
          IDS.erin,
        ]),
      ),
    );
    expect(statusState).toBe('23514');
  });

  it('keeps organization_id and user_id immutable (column privilege)', async () => {
    for (const column of ['organization_id', 'user_id']) {
      const state = await sqlState(() =>
        as(db, { userId: IDS.alice }, () =>
          db.query(
            `update public.organization_members set ${column} = ${column} where user_id = $1`,
            [IDS.erin],
          ),
        ),
      );
      expect(state, column).toBe('42501');
    }
  });
});

describe('last-owner protection', () => {
  it('lets an owner promote a second owner, then prevents removing every owner', async () => {
    const org = await createOrg(IDS.erin, 'Owner Test', 'owner-test');
    await addMember(org, IDS.dave, 'admin');
    const asErin = <T>(work: () => Promise<T>) => as(db, { userId: IDS.erin }, work);

    // Promote dave to owner (owner acting).
    await asErin(() =>
      db.query(
        `update public.organization_members set role = 'owner' where organization_id = $1 and user_id = $2`,
        [org, IDS.dave],
      ),
    );
    // Erin demotes dave back: still one owner (erin), fine.
    await asErin(() =>
      db.query(
        `update public.organization_members set role = 'admin' where organization_id = $1 and user_id = $2`,
        [org, IDS.dave],
      ),
    );
    // Make dave owner again, then have dave remove erin: dave stays the only owner, fine.
    await asErin(() =>
      db.query(
        `update public.organization_members set role = 'owner' where organization_id = $1 and user_id = $2`,
        [org, IDS.dave],
      ),
    );
    await as(db, { userId: IDS.dave }, () =>
      db.query(
        'delete from public.organization_members where organization_id = $1 and user_id = $2',
        [org, IDS.erin],
      ),
    );
    expect(
      await rows(
        'select 1 from public.organization_members where organization_id = $1 and role = $2',
        [org, 'owner'],
      ),
    ).toHaveLength(1);
  });

  it('blocks demoting, suspending or deleting the last active owner (administrative path too)', async () => {
    const org = await createOrg(IDS.dave, 'Solo Owner', 'solo-owner');
    for (const sql of [
      `update public.organization_members set role = 'admin' where organization_id = $1 and user_id = $2`,
      `update public.organization_members set status = 'suspended' where organization_id = $1 and user_id = $2`,
      `delete from public.organization_members where organization_id = $1 and user_id = $2`,
    ]) {
      // administrative actor: no end-user identity, so only the last-owner rule can stop it
      expect(await sqlState(() => db.query(sql, [org, IDS.dave])), sql).toBe('23514');
    }
    const [owner] = await rows<{ role: string; status: string }>(
      'select role, status from public.organization_members where organization_id = $1',
      [org],
    );
    expect(owner).toEqual({ role: 'owner', status: 'active' });
  });

  it('still allows deleting an organization (cascade is not blocked by the last-owner rule)', async () => {
    const org = await createOrg(IDS.carol, 'Disposable', 'disposable');
    await db.query('delete from public.organizations where id = $1', [org]);
    expect(
      await rows('select 1 from public.organization_members where organization_id = $1', [org]),
    ).toEqual([]);
  });

  it('still allows deleting a user account (cascade is not blocked by the last-owner rule)', async () => {
    const leaver = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    await addUser(db, leaver, 'leaver@example.test');
    const org = await createOrg(leaver, 'Leaver Org', 'leaver-org');
    // The shim's auth.users has no FK to cascade from, so mimic the cascade order: the
    // auth user disappears first, then its memberships are removed.
    await db.query('delete from auth.users where id = $1', [leaver]);
    await db.query(
      'delete from public.organization_members where organization_id = $1 and user_id = $2',
      [org, leaver],
    );
    expect(
      await rows('select 1 from public.organization_members where organization_id = $1', [org]),
    ).toEqual([]);
  });
});

describe('migration safety', () => {
  it('refuses to run twice (loud failure instead of silently overwriting existing objects)', async () => {
    const fresh = await createDatabase();
    const { migrationFiles, readMigration } = await import('./support/pg.js');
    const [first] = migrationFiles();
    await fresh.exec(readMigration(first ?? ''));
    expect(await sqlState(() => fresh.exec(readMigration(first ?? '')))).toBe('42P07');
    await fresh.close();
  });

  it('applies in strict filename order and every file is a forward-only migration', async () => {
    const { migrationFiles, readMigration } = await import('./support/pg.js');
    const files = migrationFiles();
    expect(files).toHaveLength(6);
    expect([...files].sort()).toEqual(files);
    for (const file of files) {
      expect(file).toMatch(/^\d{14}_[a-z0-9_]+\.sql$/);
      // No destructive statements may be executed by a migration (rollbacks live in comments).
      const executable = readMigration(file)
        .split('\n')
        .filter((line) => !line.trimStart().startsWith('--'))
        .join('\n');
      expect(executable, file).not.toMatch(/\bdrop\s+(table|schema|column|database)\b/i);
      expect(executable, file).not.toMatch(/\btruncate\b/i);
      expect(executable, file).not.toMatch(/\bdisable\s+row\s+level\s+security\b/i);
      expect(executable, file).not.toMatch(/\busing\s*\(\s*true\s*\)/i);
      expect(executable, file).not.toMatch(/service_role/i);
    }
  });
});
