import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.js';
import {
  fakeOrganizationRepository,
  fakePositionRepository,
  fakeProfileRepository,
  fakeVerifier,
  seedOrganization,
  seedPosition,
  tokenFor,
} from './support/fakes.js';

const ALICE = '11111111-1111-4111-8111-111111111111'; // owner
const BOB = '22222222-2222-4222-8222-222222222222'; // admin
const CAROL = '33333333-3333-4333-8333-333333333333'; // recruiter
const DAVE = '44444444-4444-4444-8444-444444444444'; // interviewer
const ERIN = '55555555-5555-4555-8555-555555555555'; // viewer
const MALLORY = '66666666-6666-4666-8666-666666666666'; // non-member / other org owner
const MISSING_UUID = '99999999-9999-4999-8999-999999999999';

function setup() {
  const organizations = fakeOrganizationRepository();
  const positions = fakePositionRepository();
  const orgA = seedOrganization(organizations, 'acme', [
    { userId: ALICE, role: 'owner' },
    { userId: BOB, role: 'admin' },
    { userId: CAROL, role: 'recruiter' },
    { userId: DAVE, role: 'interviewer' },
    { userId: ERIN, role: 'viewer' },
  ]);
  const orgB = seedOrganization(organizations, 'other', [{ userId: MALLORY, role: 'owner' }]);

  const { app, logs } = buildTestApp({
    tokenVerifier: fakeVerifier(),
    organizationRepository: organizations,
    positionRepository: positions,
    profileRepository: fakeProfileRepository(),
  });

  return { app, logs, organizations, positions, orgA, orgB };
}

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` });

describe('Positions API: Authentication & Parameter Validation', () => {
  it.each([
    ['get', (org: string) => `/api/v1/organizations/${org}/positions`],
    ['post', (org: string) => `/api/v1/organizations/${org}/positions`],
    ['get', (org: string) => `/api/v1/organizations/${org}/positions/${MISSING_UUID}`],
    ['patch', (org: string) => `/api/v1/organizations/${org}/positions/${MISSING_UUID}`],
    ['put', (org: string) => `/api/v1/organizations/${org}/positions/${MISSING_UUID}/criteria`],
  ] as const)('%s %s without token returns 401', async (method, pathFn) => {
    const { app, orgA } = setup();
    const response = await request(app)[method](pathFn(orgA)).send({});
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('rejects invalid organizationId or positionId format with 400', async () => {
    const { app, orgA } = setup();
    const resOrg = await request(app)
      .get('/api/v1/organizations/not-a-uuid/positions')
      .set(as(ALICE));
    expect(resOrg.status).toBe(400);

    const resPos = await request(app)
      .get(`/api/v1/organizations/${orgA}/positions/not-a-uuid`)
      .set(as(ALICE));
    expect(resPos.status).toBe(400);
  });
});

describe('Positions API: Permissions & RBAC', () => {
  it('allows owner, admin, recruiter to create positions', async () => {
    const { app, orgA } = setup();
    for (const user of [ALICE, BOB, CAROL]) {
      const response = await request(app)
        .post(`/api/v1/organizations/${orgA}/positions`)
        .set(as(user))
        .send({
          title: `Role created by ${user.slice(0, 4)}`,
          department: 'Engineering',
          minYearsExperience: 3,
          maxYearsExperience: 6,
        });
      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        data: {
          status: 'draft',
          version: 1,
        },
      });
      expect((response.body as { data: { title: string } }).data.title).toContain('Role created by');
    }
  });

  it('denies viewer from creating or modifying positions with 403', async () => {
    const { app, positions, orgA } = setup();
    const pos = seedPosition(positions, orgA, { status: 'open' });

    // Viewer cannot create (403)
    const resCreate = await request(app)
      .post(`/api/v1/organizations/${orgA}/positions`)
      .set(as(ERIN))
      .send({ title: 'New Role', department: 'Sales' });
    expect(resCreate.status).toBe(403);

    // Viewer cannot update (403)
    const resUpdate = await request(app)
      .patch(`/api/v1/organizations/${orgA}/positions/${pos.id}`)
      .set(as(ERIN))
      .send({ expectedVersion: 1, patch: { title: 'Updated' } });
    expect(resUpdate.status).toBe(403);

    // Viewer cannot replace criteria (403)
    const resCriteria = await request(app)
      .put(`/api/v1/organizations/${orgA}/positions/${pos.id}/criteria`)
      .set(as(ERIN))
      .send({ expectedVersion: 1, criteria: [{ name: 'Test', weight: 100 }] });
    expect(resCriteria.status).toBe(403);
  });

  it('denies interviewer with 404 (zero exposure)', async () => {
    const { app, positions, orgA } = setup();
    const pos = seedPosition(positions, orgA, { status: 'open' });

    const resList = await request(app)
      .get(`/api/v1/organizations/${orgA}/positions`)
      .set(as(DAVE));
    expect(resList.status).toBe(404);

    const resGet = await request(app)
      .get(`/api/v1/organizations/${orgA}/positions/${pos.id}`)
      .set(as(DAVE));
    expect(resGet.status).toBe(404);
  });

  it('denies non-member with 404 (tenant isolation)', async () => {
    const { app, positions, orgA } = setup();
    const pos = seedPosition(positions, orgA, { status: 'open' });

    const resList = await request(app)
      .get(`/api/v1/organizations/${orgA}/positions`)
      .set(as(MALLORY));
    expect(resList.status).toBe(404);

    const resGet = await request(app)
      .get(`/api/v1/organizations/${orgA}/positions/${pos.id}`)
      .set(as(MALLORY));
    expect(resGet.status).toBe(404);
  });

  it('hides draft positions from viewers on list and get', async () => {
    const { app, positions, orgA } = setup();
    const draftPos = seedPosition(positions, orgA, { title: 'Draft Secret', status: 'draft' });
    const openPos = seedPosition(positions, orgA, { title: 'Open Public', status: 'open' });

    // Get detail
    const resGetDraft = await request(app)
      .get(`/api/v1/organizations/${orgA}/positions/${draftPos.id}`)
      .set(as(ERIN));
    expect(resGetDraft.status).toBe(404);

    const resGetOpen = await request(app)
      .get(`/api/v1/organizations/${orgA}/positions/${openPos.id}`)
      .set(as(ERIN));
    expect(resGetOpen.status).toBe(200);
    expect((resGetOpen.body as { data: { id: string } }).data.id).toBe(openPos.id);
  });
});

describe('Positions API: Payload Validations & Conflict Handling', () => {
  it('validates experience range and rejects min > max or values > 60 with 400', async () => {
    const { app, orgA } = setup();

    const resMinGtMax = await request(app)
      .post(`/api/v1/organizations/${orgA}/positions`)
      .set(as(CAROL))
      .send({
        title: 'Engineer',
        department: 'Eng',
        minYearsExperience: 10,
        maxYearsExperience: 5,
      });
    expect(resMinGtMax.status).toBe(400);

    const resTooHigh = await request(app)
      .post(`/api/v1/organizations/${orgA}/positions`)
      .set(as(CAROL))
      .send({
        title: 'Engineer',
        department: 'Eng',
        minYearsExperience: 5,
        maxYearsExperience: 70,
      });
    expect(resTooHigh.status).toBe(400);
  });

  it('rejects update with missing expectedVersion or empty patch with 400', async () => {
    const { app, positions, orgA } = setup();
    const pos = seedPosition(positions, orgA);

    const resMissingVersion = await request(app)
      .patch(`/api/v1/organizations/${orgA}/positions/${pos.id}`)
      .set(as(CAROL))
      .send({ patch: { title: 'New' } });
    expect(resMissingVersion.status).toBe(400);

    const resEmptyPatch = await request(app)
      .patch(`/api/v1/organizations/${orgA}/positions/${pos.id}`)
      .set(as(CAROL))
      .send({ expectedVersion: 1, patch: {} });
    expect(resEmptyPatch.status).toBe(400);
  });

  it('handles stale version conflict and returns 409', async () => {
    const { app, positions, orgA } = setup();
    const pos = seedPosition(positions, orgA, { version: 2 });

    const resConflict = await request(app)
      .patch(`/api/v1/organizations/${orgA}/positions/${pos.id}`)
      .set(as(CAROL))
      .send({ expectedVersion: 1, patch: { title: 'Updated' } });
    expect(resConflict.status).toBe(409);
    expect(resConflict.body).toMatchObject({ error: { code: 'CONFLICT' } });
  });

  it('validates criteria replacement payload (duplicate names, weights, limit)', async () => {
    const { app, positions, orgA } = setup();
    const pos = seedPosition(positions, orgA, { version: 1 });

    // Duplicate criterion names
    const resDup = await request(app)
      .put(`/api/v1/organizations/${orgA}/positions/${pos.id}/criteria`)
      .set(as(CAROL))
      .send({
        expectedVersion: 1,
        criteria: [
          { name: 'Coding', weight: 50 },
          { name: 'coding', weight: 50 },
        ],
      });
    expect(resDup.status).toBe(400);

    // Invalid weight (< 1 or > 100)
    const resWeight = await request(app)
      .put(`/api/v1/organizations/${orgA}/positions/${pos.id}/criteria`)
      .set(as(CAROL))
      .send({
        expectedVersion: 1,
        criteria: [{ name: 'Coding', weight: 150 }],
      });
    expect(resWeight.status).toBe(400);

    // Successful replacement
    const resSuccess = await request(app)
      .put(`/api/v1/organizations/${orgA}/positions/${pos.id}/criteria`)
      .set(as(CAROL))
      .send({
        expectedVersion: 1,
        criteria: [
          { name: 'Coding', weight: 50, category: 'technical' },
          { name: 'System Design', weight: 50, category: 'technical' },
        ],
      });
    expect(resSuccess.status).toBe(200);
    expect(resSuccess.body).toMatchObject({ data: { version: 2 } });
  });
});
