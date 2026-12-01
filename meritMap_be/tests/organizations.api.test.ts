import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { AppError } from '../src/utils/AppError.js';
import { buildTestApp } from './helpers.js';
import {
  fakeOrganizationRepository,
  fakeProfileRepository,
  fakeVerifier,
  seedOrganization,
  tokenFor,
} from './support/fakes.js';

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';
const CAROL = '33333333-3333-4333-8333-333333333333';
const ERIN = '55555555-5555-4555-8555-555555555555';
const MALLORY = '66666666-6666-4666-8666-666666666666';
const MISSING_ORG = '99999999-9999-4999-8999-999999999999';

function setup() {
  const organizations = fakeOrganizationRepository();
  const orgA = seedOrganization(organizations, 'acme', [
    { userId: ALICE, role: 'owner' },
    { userId: BOB, role: 'admin' },
    { userId: CAROL, role: 'recruiter' },
    { userId: ERIN, role: 'viewer' },
  ]);
  const orgB = seedOrganization(organizations, 'other', [{ userId: MALLORY, role: 'owner' }]);
  const { app, logs } = buildTestApp({
    tokenVerifier: fakeVerifier(),
    organizationRepository: organizations,
    profileRepository: fakeProfileRepository(),
  });
  return { app, logs, organizations, orgA, orgB };
}

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` });

describe('authentication is required on every organization route', () => {
  it.each([
    ['get', '/api/v1/organizations'],
    ['post', '/api/v1/organizations'],
    ['get', `/api/v1/organizations/${MISSING_ORG}`],
    ['get', `/api/v1/organizations/${MISSING_ORG}/members`],
    ['get', '/api/v1/profile/me'],
    ['patch', '/api/v1/profile/me'],
  ] as const)(
    '%s %s without a token returns 401 and runs no repository code',
    async (method, path) => {
      const { app, organizations } = setup();
      const call = request(app)[method](path);
      const response = await call.send({ name: 'x', slug: 'xxx', fullName: 'x' });
      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
      expect(organizations.calls).toEqual([]);
    },
  );

  it('rejects an invalid token with 401', async () => {
    const { app } = setup();
    const response = await request(app)
      .get('/api/v1/organizations')
      .set('Authorization', 'Bearer nonsense');
    expect(response.status).toBe(401);
  });

  it('does not mount protected routes when Supabase is not configured (fail closed, 404)', async () => {
    const { app } = buildTestApp(); // no verifier/repositories and no SUPABASE_* env
    expect((await request(app).get('/api/v1/organizations')).status).toBe(404);
    expect((await request(app).get('/api/v1/profile/me')).status).toBe(404);
  });
});

describe('GET /organizations', () => {
  it('returns only the organizations the verified user belongs to, with their own role', async () => {
    const { app, orgA } = setup();
    const response = await request(app).get('/api/v1/organizations').set(as(CAROL));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [expect.objectContaining({ id: orgA, slug: 'acme', role: 'recruiter' })],
    });
  });

  it('never lists another tenant’s organization', async () => {
    const { app, orgB } = setup();
    const response = await request(app).get('/api/v1/organizations').set(as(ALICE));
    expect(JSON.stringify(response.body)).not.toContain(orgB);
  });

  it('returns an empty list for a user with no memberships', async () => {
    const { app } = setup();
    const response = await request(app)
      .get('/api/v1/organizations')
      .set(as('77777777-7777-4777-8777-777777777777'));
    expect(response.body).toEqual({ data: [] });
  });

  it('ignores a client-supplied user id in the query string and headers', async () => {
    const { app, orgA } = setup();
    const response = await request(app)
      .get(`/api/v1/organizations?userId=${ALICE}&user_id=${ALICE}`)
      .set({ ...as(MALLORY), 'X-User-Id': ALICE });
    expect(JSON.stringify(response.body)).not.toContain(orgA);
  });

  it('only exposes allowlisted fields', async () => {
    const { app } = setup();
    const response = await request(app).get('/api/v1/organizations').set(as(ALICE));
    const [org] = (response.body as { data: Record<string, unknown>[] }).data;
    expect(Object.keys(org ?? {}).sort()).toEqual([
      'createdAt',
      'id',
      'name',
      'role',
      'slug',
      'updatedAt',
    ]);
  });
});

describe('POST /organizations', () => {
  it('creates an organization owned by the VERIFIED caller', async () => {
    const { app, organizations } = setup();
    const response = await request(app)
      .post('/api/v1/organizations')
      .set(as(CAROL))
      .send({ name: 'Carol Co', slug: 'carol-co' });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      data: { name: 'Carol Co', slug: 'carol-co', role: 'owner' },
    });
    expect(organizations.calls.at(-1)).toEqual({ method: 'create', userId: CAROL });
    const created = organizations.records.find((r) => r.slug === 'carol-co');
    expect(created?.members).toEqual([expect.objectContaining({ userId: CAROL, role: 'owner' })]);
  });

  it.each([
    ['ownerId', { ownerId: MALLORY }],
    ['owner_id', { owner_id: MALLORY }],
    ['createdBy', { createdBy: MALLORY }],
    ['role', { role: 'owner' }],
    ['userId', { userId: MALLORY }],
    ['members', { members: [{ userId: MALLORY, role: 'owner' }] }],
  ])('rejects a client-supplied %s instead of silently ignoring it', async (_field, extra) => {
    const { app, organizations } = setup();
    const before = organizations.records.length;
    const response = await request(app)
      .post('/api/v1/organizations')
      .set(as(CAROL))
      .send({ name: 'Carol Co', slug: 'carol-co', ...extra });
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    expect(organizations.records).toHaveLength(before);
    expect(JSON.stringify(response.body)).not.toContain(MALLORY);
  });

  it.each([
    ['missing body', undefined],
    ['empty object', {}],
    ['short name', { name: 'A', slug: 'valid-slug' }],
    ['long name', { name: 'x'.repeat(101), slug: 'valid-slug' }],
    ['control characters', { name: 'Bad\u0000Name', slug: 'valid-slug' }],
    ['uppercase slug', { name: 'Fine', slug: 'Bad-Slug' }],
    ['slug with spaces', { name: 'Fine', slug: 'bad slug' }],
    ['slug path traversal', { name: 'Fine', slug: '../etc' }],
    ['non-string name', { name: 123, slug: 'valid-slug' }],
  ])('rejects %s with 400', async (_label, body) => {
    const { app, organizations } = setup();
    const before = organizations.records.length;
    const response = await request(app).post('/api/v1/organizations').set(as(CAROL)).send(body);
    expect(response.status).toBe(400);
    expect(organizations.records).toHaveLength(before);
  });

  it('maps a duplicate slug to a safe 409', async () => {
    const { app } = setup();
    const response = await request(app)
      .post('/api/v1/organizations')
      .set(as(CAROL))
      .send({ name: 'Dup', slug: 'acme' });
    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ error: { code: 'CONFLICT' } });
  });

  it('leaves no ownerless organization when creation fails, and returns a generic 500', async () => {
    const { app, organizations } = setup();
    organizations.failNextCreate = new AppError({
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
      cause: new Error('relation "public.secret_table" violates constraint "x"'),
    });
    const before = organizations.records.length;
    const response = await request(app)
      .post('/api/v1/organizations')
      .set(as(CAROL))
      .send({ name: 'Fine', slug: 'fine-co' });
    expect(response.status).toBe(500);
    expect(JSON.stringify(response.body)).not.toMatch(/secret_table|constraint/);
    expect(organizations.records).toHaveLength(before);
    for (const record of organizations.records) {
      expect(record.members.some((m) => m.role === 'owner')).toBe(true);
    }
  });
});

describe('GET /organizations/:organizationId', () => {
  it('returns the organization to a member', async () => {
    const { app, orgA } = setup();
    const response = await request(app).get(`/api/v1/organizations/${orgA}`).set(as(ERIN));
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ data: { id: orgA, role: 'viewer' } });
  });

  it('returns an identical 404 for a guessed UUID of another tenant and for a missing one', async () => {
    const { app, orgA } = setup();
    const foreign = await request(app).get(`/api/v1/organizations/${orgA}`).set(as(MALLORY));
    const missing = await request(app).get(`/api/v1/organizations/${MISSING_ORG}`).set(as(MALLORY));
    expect(foreign.status).toBe(404);
    expect(missing.status).toBe(404);
    const strip = (body: { error: { requestId: string } }) => ({ ...body.error, requestId: '-' });
    expect(strip(foreign.body as never)).toEqual(strip(missing.body as never));
  });

  it('hides the organization from a suspended member', async () => {
    const { app, organizations } = setup();
    const id = seedOrganization(organizations, 'suspended-test', [
      { userId: ALICE, role: 'owner' },
      { userId: ERIN, role: 'viewer', status: 'suspended' },
    ]);
    expect((await request(app).get(`/api/v1/organizations/${id}`).set(as(ERIN))).status).toBe(404);
  });

  it.each(['not-a-uuid', '123', '../etc/passwd', "1'; drop table organizations;--"])(
    'rejects the malformed id %j with 400 before touching the repository',
    async (id) => {
      const { app, organizations } = setup();
      const response = await request(app)
        .get(`/api/v1/organizations/${encodeURIComponent(id)}`)
        .set(as(ALICE));
      expect(response.status).toBe(400);
      expect(organizations.calls).toEqual([]);
    },
  );
});

describe('GET /organizations/:organizationId/members', () => {
  it('gives an owner or admin the whole roster, with no email or profile data', async () => {
    const { app, orgA } = setup();
    for (const user of [ALICE, BOB]) {
      const response = await request(app)
        .get(`/api/v1/organizations/${orgA}/members`)
        .set(as(user));
      expect(response.status).toBe(200);
      const data = (response.body as { data: Record<string, unknown>[] }).data;
      expect(data).toHaveLength(4);
      for (const member of data) {
        expect(Object.keys(member).sort()).toEqual(['createdAt', 'id', 'role', 'status', 'userId']);
      }
    }
  });

  it.each([
    ['recruiter', CAROL],
    ['viewer', ERIN],
  ])('shows a %s only their own membership', async (_role, user) => {
    const { app, orgA } = setup();
    const response = await request(app).get(`/api/v1/organizations/${orgA}/members`).set(as(user));
    expect(response.status).toBe(200);
    expect((response.body as { data: { userId: string }[] }).data.map((m) => m.userId)).toEqual([
      user,
    ]);
  });

  it('returns 404 (not 403, not an empty list) to a non-member', async () => {
    const { app, orgA } = setup();
    const response = await request(app)
      .get(`/api/v1/organizations/${orgA}/members`)
      .set(as(MALLORY));
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: { code: 'ORGANIZATION_NOT_FOUND' } });
  });
});

describe('no membership-management endpoints exist yet (8C is read-only for roles)', () => {
  it.each([
    ['patch', (id: string) => `/api/v1/organizations/${id}/members/${BOB}`],
    ['put', (id: string) => `/api/v1/organizations/${id}/members/${BOB}`],
    ['delete', (id: string) => `/api/v1/organizations/${id}/members/${BOB}`],
    ['post', (id: string) => `/api/v1/organizations/${id}/members`],
    ['patch', (id: string) => `/api/v1/organizations/${id}`],
    ['delete', (id: string) => `/api/v1/organizations/${id}`],
  ] as const)(
    '%s is not routable, so a client cannot attempt a self-promotion over HTTP',
    async (method, path) => {
      const { app, orgA, organizations } = setup();
      const before = JSON.stringify(organizations.records);
      const call = request(app)[method](path(orgA));
      const response = await call.set(as(CAROL)).send({ role: 'owner' });
      expect(response.status).toBe(404);
      expect(JSON.stringify(organizations.records)).toBe(before);
    },
  );
});
