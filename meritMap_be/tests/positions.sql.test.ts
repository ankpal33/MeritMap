import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { IDS, addUser, as, migratedDatabase, sqlState } from './support/pg.js';

/**
 * Positions SQL, Lifecycle & RLS Test Suite
 * Executed in local PGlite (in-process PostgreSQL engine).
 */
let db: PGlite;
let orgA: string;
let orgB: string;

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

const FRANK_ID = '77777777-7777-4777-8777-777777777777';

beforeAll(async () => {
  db = await migratedDatabase();
  for (const [name, id] of Object.entries(IDS)) {
    await addUser(db, id, `${name}@example.test`);
  }
  await addUser(db, FRANK_ID, 'frank@example.test');

  // Org A: alice = owner, bob = admin, carol = recruiter, dave = interviewer, erin = viewer, frank = suspended recruiter
  orgA = await createOrg(IDS.alice, 'Acme Corp', 'acme');
  orgB = await createOrg(IDS.mallory, 'Other Org', 'other-org');

  await addMember(orgA, IDS.bob, 'admin');
  await addMember(orgA, IDS.carol, 'recruiter');
  await addMember(orgA, IDS.dave, 'interviewer');
  await addMember(orgA, IDS.erin, 'viewer');
  await addMember(orgA, FRANK_ID, 'recruiter', 'suspended');
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('Position Creation & Field Defaults', () => {
  it('creates position always in draft status with version=1 and created_by=auth.uid()', async () => {
    const created = await as(db, { userId: IDS.carol }, async () => {
      return await rows<{
        id: string;
        status: string;
        version: number;
        created_by: string;
        organization_id: string;
        min_years_experience: number;
        max_years_experience: number;
      }>(
        `insert into public.positions (
           organization_id, title, department, employment_type, workplace_type, location,
           min_years_experience, max_years_experience, description, responsibilities
         ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         returning id, status, version, created_by, organization_id, min_years_experience, max_years_experience`,
        [
          orgA,
          'Senior Backend Engineer',
          'Engineering',
          'Full-time',
          'Remote',
          'Global Remote',
          3,
          8,
          'Build scalable distributed systems',
          ['Design systems', 'Mentor engineers'],
        ],
      );
    });

    expect(created).toHaveLength(1);
    expect(created[0]?.status).toBe('draft');
    expect(created[0]?.version).toBe(1);
    expect(created[0]?.created_by).toBe(IDS.carol);
    expect(created[0]?.organization_id).toBe(orgA);
    expect(created[0]?.min_years_experience).toBe(3);
    expect(created[0]?.max_years_experience).toBe(8);
  });

  it('rejects position insert if title or department is empty', async () => {
    const errTitle = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `insert into public.positions (organization_id, title, department)
           values ($1, $2, $3)`,
          [orgA, '   ', 'Engineering'],
        ),
      ),
    );
    expect(errTitle).toBe('23514'); // check_violation chk_positions_title_length

    const errDept = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `insert into public.positions (organization_id, title, department)
           values ($1, $2, $3)`,
          [orgA, 'Valid Title', ''],
        ),
      ),
    );
    expect(errDept).toBe('23514'); // check_violation chk_positions_department_length
  });

  it('rejects experience range when min < 0, max > 60, or min > max', async () => {
    const errNegativeMin = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `insert into public.positions (organization_id, title, department, min_years_experience, max_years_experience)
           values ($1, $2, $3, -1, 5)`,
          [orgA, 'Title', 'Dept'],
        ),
      ),
    );
    expect(errNegativeMin).toBe('23514');

    const errMaxTooHigh = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `insert into public.positions (organization_id, title, department, min_years_experience, max_years_experience)
           values ($1, $2, $3, 5, 65)`,
          [orgA, 'Title', 'Dept'],
        ),
      ),
    );
    expect(errMaxTooHigh).toBe('23514');

    const errMinGreaterThanMax = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `insert into public.positions (organization_id, title, department, min_years_experience, max_years_experience)
           values ($1, $2, $3, 10, 5)`,
          [orgA, 'Title', 'Dept'],
        ),
      ),
    );
    expect(errMinGreaterThanMax).toBe('23514');
  });

  it('rejects text array containing duplicate or invalid length items', async () => {
    const errDuplicates = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `insert into public.positions (organization_id, title, department, responsibilities)
           values ($1, $2, $3, $4)`,
          [orgA, 'Title', 'Dept', ['Item 1', 'Item 1']],
        ),
      ),
    );
    expect(errDuplicates).toBe('23514'); // validate_text_array returns false

    const errWhitespaceItem = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `insert into public.positions (organization_id, title, department, responsibilities)
           values ($1, $2, $3, $4)`,
          [orgA, 'Title', 'Dept', ['   ']],
        ),
      ),
    );
    expect(errWhitespaceItem).toBe('23514');
  });
});

describe('Direct Table Mutation Restrictions (Least Privilege)', () => {
  it('denies direct UPDATE on positions to authenticated users', async () => {
    // Insert a test position as carol
    const inserted = await as(db, { userId: IDS.carol }, () =>
      rows<{ id: string }>(
        `insert into public.positions (organization_id, title, department)
         values ($1, $2, $3) returning id`,
        [orgA, 'Direct Update Target', 'Engineering'],
      ),
    );
    const posId = inserted[0]?.id;

    // Direct UPDATE attempt should be rejected with 42501 (permission denied)
    const err = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`update public.positions set title = 'Hacked' where id = $1`, [posId]),
      ),
    );
    expect(err).toBe('42501');
  });

  it('denies direct INSERT, UPDATE, DELETE on position_criteria to authenticated users', async () => {
    const inserted = await as(db, { userId: IDS.carol }, () =>
      rows<{ id: string }>(
        `insert into public.positions (organization_id, title, department)
         values ($1, $2, $3) returning id`,
        [orgA, 'Criteria Target', 'Engineering'],
      ),
    );
    const posId = inserted[0]?.id;

    const errInsert = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `insert into public.position_criteria (position_id, organization_id, name, weight)
           values ($1, $2, $3, $4)`,
          [posId, orgA, 'Direct Criterion', 50],
        ),
      ),
    );
    expect(errInsert).toBe('42501');

    const errUpdate = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`update public.position_criteria set weight = 60 where position_id = $1`, [posId]),
      ),
    );
    expect(errUpdate).toBe('42501');

    const errDelete = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`delete from public.position_criteria where position_id = $1`, [posId]),
      ),
    );
    expect(errDelete).toBe('42501');
  });
});

describe('Role-Based Visibility (SELECT Policies)', () => {
  let draftPosId: string;
  let openPosId: string;

  beforeAll(async () => {
    // 1. Create a draft position
    const draftRes = await as(db, { userId: IDS.alice }, () =>
      rows<{ id: string }>(
        `insert into public.positions (organization_id, title, department)
         values ($1, $2, $3) returning id`,
        [orgA, 'Draft Position', 'Product'],
      ),
    );
    draftPosId = draftRes[0]?.id ?? '';

    // Add criteria for draft position
    await as(db, { userId: IDS.alice }, () =>
      rows(
        `select * from public.replace_position_criteria($1, 1, $2::jsonb)`,
        [draftPosId, JSON.stringify([{ name: 'Product Sense', weight: 100 }])],
      ),
    );

    // 2. Create an open position (version is 2 after replace_criteria)
    const openRes = await as(db, { userId: IDS.alice }, () =>
      rows<{ id: string }>(
        `insert into public.positions (organization_id, title, department)
         values ($1, $2, $3) returning id`,
        [orgA, 'Open Position', 'Engineering'],
      ),
    );
    openPosId = openRes[0]?.id ?? '';

    await as(db, { userId: IDS.alice }, () =>
      rows(
        `select * from public.replace_position_criteria($1, 1, $2::jsonb)`,
        [openPosId, JSON.stringify([{ name: 'System Design', weight: 100 }])],
      ),
    );

    await as(db, { userId: IDS.alice }, () =>
      rows(
        `select * from public.update_position($1, 2, '{"status":"open"}'::jsonb)`,
        [openPosId],
      ),
    );
  });

  it('owner, admin, and recruiter see all positions in orgA (draft and open)', async () => {
    for (const userId of [IDS.alice, IDS.bob, IDS.carol]) {
      const positions = await as(db, { userId }, () =>
        rows<{ id: string }>('select id from public.positions where organization_id = $1', [orgA]),
      );
      const ids = positions.map((p) => p.id);
      expect(ids).toContain(draftPosId);
      expect(ids).toContain(openPosId);
    }
  });

  it('viewer sees only non-draft positions (open) and cannot see draft positions', async () => {
    const positions = await as(db, { userId: IDS.erin }, () =>
      rows<{ id: string; status: string }>(
        'select id, status from public.positions where organization_id = $1',
        [orgA],
      ),
    );
    const ids = positions.map((p) => p.id);
    expect(ids).toContain(openPosId);
    expect(ids).not.toContain(draftPosId);
    for (const pos of positions) {
      expect(pos.status).not.toBe('draft');
    }
  });

  it('viewer sees criteria only for non-draft positions', async () => {
    const criteria = await as(db, { userId: IDS.erin }, () =>
      rows<{ position_id: string; name: string }>(
        'select position_id, name from public.position_criteria where organization_id = $1',
        [orgA],
      ),
    );
    const parentIds = criteria.map((c) => c.position_id);
    expect(parentIds).toContain(openPosId);
    expect(parentIds).not.toContain(draftPosId);
  });

  it('interviewer cannot see any positions or criteria', async () => {
    const positions = await as(db, { userId: IDS.dave }, () =>
      rows('select id from public.positions where organization_id = $1', [orgA]),
    );
    expect(positions).toEqual([]);

    const criteria = await as(db, { userId: IDS.dave }, () =>
      rows('select id from public.position_criteria where organization_id = $1', [orgA]),
    );
    expect(criteria).toEqual([]);
  });

  it('enforces cross-organization tenant isolation', async () => {
    // 1. Mallory creates a position in Org B
    const posB = await as(db, { userId: IDS.mallory }, () =>
      rows<{ id: string }>(
        `insert into public.positions (organization_id, title, department)
         values ($1, $2, $3) returning id`,
        [orgB, 'Org B Secret Role', 'Operations'],
      ),
    );
    const posBId = posB[0]?.id ?? '';

    // 2. Alice (Org A owner) cannot see Org B position
    const aliceViewsB = await as(db, { userId: IDS.alice }, () =>
      rows('select id from public.positions where id = $1', [posBId]),
    );
    expect(aliceViewsB).toEqual([]);

    // 3. Mallory (Org B owner) cannot see Org A positions
    const malloryViewsA = await as(db, { userId: IDS.mallory }, () =>
      rows('select id from public.positions where organization_id = $1', [orgA]),
    );
    expect(malloryViewsA).toEqual([]);

    // 4. Mallory cannot update Org A position
    const errUpdate = await as(db, { userId: IDS.mallory }, () =>
      sqlState(() =>
        rows(
          `select * from public.update_position($1, 1, '{"title":"Hacked"}'::jsonb)`,
          [draftPosId],
        ),
      ),
    );
    expect(errUpdate).toBe('42501'); // Unauthorized
  });

  it('denies suspended members from mutating positions', async () => {
    const err = await as(db, { userId: FRANK_ID }, () =>
      sqlState(() =>
        rows(
          `select * from public.update_position($1, 1, '{"title":"Suspended Attempt"}'::jsonb)`,
          [draftPosId],
        ),
      ),
    );
    expect(err).toBe('42501');
  });
});

describe('update_position RPC: Concurrency, Input Validation & Lifecycle', () => {
  let posId: string;

  beforeAll(async () => {
    const res = await as(db, { userId: IDS.carol }, () =>
      rows<{ id: string }>(
        `insert into public.positions (organization_id, title, department)
         values ($1, $2, $3) returning id`,
        [orgA, 'Lifecycle Test Role', 'Design'],
      ),
    );
    posId = res[0]?.id ?? '';
  });

  it('rejects null, zero or negative expected_version', async () => {
    const errNull = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`select * from public.update_position($1, null, '{"title":"A"}'::jsonb)`, [posId]),
      ),
    );
    expect(errNull).toBe('22023');

    const errZero = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`select * from public.update_position($1, 0, '{"title":"A"}'::jsonb)`, [posId]),
      ),
    );
    expect(errZero).toBe('22023');
  });

  it('rejects stale expected_version with 40001 (Conflict)', async () => {
    const errStale = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`select * from public.update_position($1, 999, '{"title":"Stale"}'::jsonb)`, [posId]),
      ),
    );
    expect(errStale).toBe('40001');
  });

  it('rejects empty patch and disallowed fields', async () => {
    const errEmpty = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`select * from public.update_position($1, 1, '{}'::jsonb)`, [posId]),
      ),
    );
    expect(errEmpty).toBe('22023');

    const errDisallowed = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`select * from public.update_position($1, 1, '{"version": 5}'::jsonb)`, [posId]),
      ),
    );
    expect(errDisallowed).toBe('22023');

    const errDisallowedCreatedBy = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`select * from public.update_position($1, 1, '{"created_by": "00000000-0000-0000-0000-000000000000"}'::jsonb)`, [posId]),
      ),
    );
    expect(errDisallowedCreatedBy).toBe('22023');
  });

  it('rejects no-op updates when patch values match existing data', async () => {
    const errNoop = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(`select * from public.update_position($1, 1, '{"title":"Lifecycle Test Role"}'::jsonb)`, [posId]),
      ),
    );
    expect(errNoop).toBe('22000');
  });

  it('successfully updates permitted fields and increments version to 2', async () => {
    const res = await as(db, { userId: IDS.carol }, () =>
      rows<{ id: string; version: number; title: string; min_years_experience: number }>(
        `select id, version, title, min_years_experience from public.update_position(
           $1, 1, '{"title":"Lead Designer", "min_years_experience": 6}'::jsonb
         )`,
        [posId],
      ),
    );
    expect(res).toHaveLength(1);
    expect(res[0]?.version).toBe(2);
    expect(res[0]?.title).toBe('Lead Designer');
    expect(res[0]?.min_years_experience).toBe(6);
  });

  it('enforces archive and restore lifecycle graph & operation isolation', async () => {
    // 1. Cannot archive and edit title in the same request
    const errMixedArchive = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.update_position($1, 2, '{"status":"archived", "title":"New Title"}'::jsonb)`,
          [posId],
        ),
      ),
    );
    expect(errMixedArchive).toBe('22000');

    // 2. Archive from draft successfully (posId version is 2 -> becomes 3)
    const archivedRes = await as(db, { userId: IDS.carol }, () =>
      rows<{ status: string; previous_status: string; archived_at: string; version: number }>(
        `select status, previous_status, archived_at, version from public.update_position(
           $1, 2, '{"status":"archived"}'::jsonb
         )`,
        [posId],
      ),
    );
    expect(archivedRes[0]?.status).toBe('archived');
    expect(archivedRes[0]?.previous_status).toBe('draft');
    expect(archivedRes[0]?.archived_at).toBeTruthy();
    expect(archivedRes[0]?.version).toBe(3);

    // 3. Modifying an archived position fails
    const errEditArchived = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.update_position($1, 3, '{"title":"Try Modify"}'::jsonb)`,
          [posId],
        ),
      ),
    );
    expect(errEditArchived).toBe('22000');

    // 4. Restore directly to open fails
    const errRestoreToOpen = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.update_position($1, 3, '{"status":"open"}'::jsonb)`,
          [posId],
        ),
      ),
    );
    expect(errRestoreToOpen).toBe('22000');

    // 5. Restore to draft succeeds (version 3 -> 4)
    const restoredRes = await as(db, { userId: IDS.carol }, () =>
      rows<{ status: string; previous_status: string | null; archived_at: string | null; version: number }>(
        `select status, previous_status, archived_at, version from public.update_position(
           $1, 3, '{"status":"draft"}'::jsonb
         )`,
        [posId],
      ),
    );
    expect(restoredRes[0]?.status).toBe('draft');
    expect(restoredRes[0]?.previous_status).toBeNull();
    expect(restoredRes[0]?.archived_at).toBeNull();
    expect(restoredRes[0]?.version).toBe(4);
  });
});

describe('replace_position_criteria RPC: Concurrency, Validation & Open State', () => {
  let posId: string;

  beforeAll(async () => {
    const res = await as(db, { userId: IDS.carol }, () =>
      rows<{ id: string }>(
        `insert into public.positions (organization_id, title, department)
         values ($1, $2, $3) returning id`,
        [orgA, 'Full Stack Engineer', 'Engineering'],
      ),
    );
    posId = res[0]?.id ?? '';
  });

  it('rejects criterion with unknown fields or invalid types', async () => {
    // Unknown field in criterion
    const errUnknownField = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.replace_position_criteria($1, 1, $2::jsonb)`,
          [posId, JSON.stringify([{ name: 'Test', weight: 50, unknown_prop: 'val' }])],
        ),
      ),
    );
    expect(errUnknownField).toBe('22023');

    // Non-string name
    const errInvalidName = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.replace_position_criteria($1, 1, $2::jsonb)`,
          [posId, JSON.stringify([{ name: 123, weight: 50 }])],
        ),
      ),
    );
    expect(errInvalidName).toBe('22023');

    // Non-numeric weight
    const errInvalidWeight = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.replace_position_criteria($1, 1, $2::jsonb)`,
          [posId, JSON.stringify([{ name: 'Skill', weight: 'heavy' }])],
        ),
      ),
    );
    expect(errInvalidWeight).toBe('22023');

    // Weight out of 1-100 range
    const errWeightRange = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.replace_position_criteria($1, 1, $2::jsonb)`,
          [posId, JSON.stringify([{ name: 'Skill', weight: 150 }])],
        ),
      ),
    );
    expect(errWeightRange).toBe('22000');

    // More than 30 criteria
    const thirtyOneCriteria = Array.from({ length: 31 }, (_, i) => ({
      name: `Skill ${i + 1}`,
      weight: 1,
    }));
    const errMaxCount = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.replace_position_criteria($1, 1, $2::jsonb)`,
          [posId, JSON.stringify(thirtyOneCriteria)],
        ),
      ),
    );
    expect(errMaxCount).toBe('22000');

    // Invalid category
    const errInvalidCat = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.replace_position_criteria($1, 1, $2::jsonb)`,
          [posId, JSON.stringify([{ name: 'Skill', weight: 50, category: 'non_existent_category' }])],
        ),
      ),
    );
    expect(errInvalidCat).toBe('22000');
  });

  it('atomically replaces criteria and increments parent version exactly once', async () => {
    // Replace with 2 criteria on draft position (version 1 -> 2)
    const res1 = await as(db, { userId: IDS.carol }, () =>
      rows<{ id: string; version: number }>(
        `select id, version from public.replace_position_criteria($1, 1, $2::jsonb)`,
        [
          posId,
          JSON.stringify([
            { name: 'TypeScript', weight: 60, category: 'technical' },
            { name: 'Architecture', weight: 40, category: 'technical' },
          ]),
        ],
      ),
    );
    expect(res1[0]?.version).toBe(2);

    const criteria1 = await as(db, { userId: IDS.carol }, () =>
      rows<{ name: string; weight: number }>(
        'select name, weight from public.position_criteria where position_id = $1 order by name',
        [posId],
      ),
    );
    expect(criteria1).toHaveLength(2);
    expect(criteria1[0]?.name).toBe('Architecture');
    expect(criteria1[1]?.name).toBe('TypeScript');

    // Replace with 1 criterion (version 2 -> 3)
    const res2 = await as(db, { userId: IDS.carol }, () =>
      rows<{ id: string; version: number }>(
        `select id, version from public.replace_position_criteria($1, 2, $2::jsonb)`,
        [
          posId,
          JSON.stringify([
            { name: 'Full Stack Mastery', weight: 100, category: 'domain' },
          ]),
        ],
      ),
    );
    expect(res2[0]?.version).toBe(3);

    const criteria2 = await as(db, { userId: IDS.carol }, () =>
      rows<{ name: string; weight: number }>(
        'select name, weight from public.position_criteria where position_id = $1',
        [posId],
      ),
    );
    expect(criteria2).toHaveLength(1);
    expect(criteria2[0]?.name).toBe('Full Stack Mastery');
  });

  it('enforces total weight = 100 when opening a position and while in open state', async () => {
    // 1. Create a draft position with criteria sum = 60
    const res = await as(db, { userId: IDS.carol }, () =>
      rows<{ id: string }>(
        `insert into public.positions (organization_id, title, department)
         values ($1, $2, $3) returning id`,
        [orgA, 'Incomplete Role', 'Engineering'],
      ),
    );
    const incompletePosId = res[0]?.id ?? '';

    await as(db, { userId: IDS.carol }, () =>
      rows(
        `select * from public.replace_position_criteria($1, 1, $2::jsonb)`,
        [incompletePosId, JSON.stringify([{ name: 'Partial Skill', weight: 60 }])],
      ),
    );

    // 2. Attempt to transition to 'open' with sum=60 fails
    const errOpen = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.update_position($1, 2, '{"status":"open"}'::jsonb)`,
          [incompletePosId],
        ),
      ),
    );
    expect(errOpen).toBe('22000'); // Cannot open: must sum to 100%

    // 3. Fix criteria to total 100 (version 2 -> 3)
    await as(db, { userId: IDS.carol }, () =>
      rows(
        `select * from public.replace_position_criteria($1, 2, $2::jsonb)`,
        [
          incompletePosId,
          JSON.stringify([
            { name: 'Skill 1', weight: 50 },
            { name: 'Skill 2', weight: 50 },
          ]),
        ],
      ),
    );

    // 4. Now transition to 'open' succeeds (version 3 -> 4)
    const openRes = await as(db, { userId: IDS.carol }, () =>
      rows<{ status: string; version: number }>(
        `select status, version from public.update_position($1, 3, '{"status":"open"}'::jsonb)`,
        [incompletePosId],
      ),
    );
    expect(openRes[0]?.status).toBe('open');
    expect(openRes[0]?.version).toBe(4);

    // 5. While in 'open' status, replacing criteria with sum != 100 fails
    const errMutateOpenCriteria = await as(db, { userId: IDS.carol }, () =>
      sqlState(() =>
        rows(
          `select * from public.replace_position_criteria($1, 4, $2::jsonb)`,
          [incompletePosId, JSON.stringify([{ name: 'Reduced Skill', weight: 50 }])],
        ),
      ),
    );
    expect(errMutateOpenCriteria).toBe('22000'); // Open position criteria weights must sum to 100%
  });
});

describe('Anonymous Access Rejection', () => {
  it('rejects anonymous access to update_position and replace_position_criteria', async () => {
    const errUpdate = await as(db, 'anon', () =>
      sqlState(() =>
        rows(
          `select * from public.update_position('00000000-0000-0000-0000-000000000000', 1, '{"title":"A"}'::jsonb)`,
        ),
      ),
    );
    expect(errUpdate).toBe('42501');

    const errReplace = await as(db, 'anon', () =>
      sqlState(() =>
        rows(
          `select * from public.replace_position_criteria('00000000-0000-0000-0000-000000000000', 1, '[]'::jsonb)`,
        ),
      ),
    );
    expect(errReplace).toBe('42501');

    const errHelper = await as(db, 'anon', () =>
      sqlState(() =>
        rows(`select private.validate_text_array(array['a'], 10, 1, 100)`),
      ),
    );
    expect(errHelper).toBe('42501');
  });

  it('allows authenticated users to execute private.validate_text_array', async () => {
    const valid = await as(db, { userId: IDS.alice }, () =>
      rows<{ result: boolean }>(
        `select private.validate_text_array(array['Valid item'], 10, 1, 100) as result`,
      ),
    );
    expect(valid[0]?.result).toBe(true);
  });
});
