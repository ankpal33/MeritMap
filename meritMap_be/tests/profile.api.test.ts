import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.js';
import {
  fakeOrganizationRepository,
  fakeProfileRepository,
  fakeVerifier,
  tokenFor,
} from './support/fakes.js';

const ALICE = '11111111-1111-4111-8111-111111111111';
const MALLORY = '66666666-6666-4666-8666-666666666666';

function setup(seed: readonly string[] = [ALICE, MALLORY]) {
  const profiles = fakeProfileRepository(seed);
  const { app } = buildTestApp({
    tokenVerifier: fakeVerifier(),
    profileRepository: profiles,
    organizationRepository: fakeOrganizationRepository(),
  });
  return { app, profiles };
}
const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` });

describe('GET /profile/me', () => {
  it('returns the caller’s own profile', async () => {
    const { app } = setup();
    const response = await request(app).get('/api/v1/profile/me').set(as(ALICE));
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ data: { id: ALICE, fullName: null, avatarUrl: null } });
  });

  it('exposes only allowlisted fields', async () => {
    const { app } = setup();
    const response = await request(app).get('/api/v1/profile/me').set(as(ALICE));
    expect(Object.keys((response.body as { data: object }).data).sort()).toEqual([
      'avatarUrl',
      'createdAt',
      'email',
      'fullName',
      'id',
      'updatedAt',
    ]);
  });

  it('cannot be pointed at another user via query, header or path', async () => {
    const { app } = setup();
    const response = await request(app)
      .get(`/api/v1/profile/me?id=${ALICE}&userId=${ALICE}`)
      .set({ ...as(MALLORY), 'X-User-Id': ALICE });
    expect((response.body as { data: { id: string } }).data.id).toBe(MALLORY);
    expect((await request(app).get(`/api/v1/profile/${ALICE}`).set(as(MALLORY))).status).toBe(404);
  });

  it('lazily creates a missing profile for the caller only', async () => {
    const { app, profiles } = setup([]);
    const response = await request(app).get('/api/v1/profile/me').set(as(ALICE));
    expect(response.status).toBe(200);
    expect([...profiles.rows.keys()]).toEqual([ALICE]);
  });
});

describe('PATCH /profile/me', () => {
  it('updates permitted fields on the caller’s own profile only', async () => {
    const { app, profiles } = setup();
    const response = await request(app)
      .patch('/api/v1/profile/me')
      .set(as(ALICE))
      .send({ fullName: '  Alice Doe  ', avatarUrl: 'https://cdn.example.com/a.png' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      data: { fullName: 'Alice Doe', avatarUrl: 'https://cdn.example.com/a.png' },
    });
    expect(profiles.rows.get(ALICE)?.fullName).toBe('Alice Doe');
    expect(profiles.rows.get(MALLORY)?.fullName).toBeNull();
  });

  it('allows clearing a field with null', async () => {
    const { app } = setup();
    await request(app).patch('/api/v1/profile/me').set(as(ALICE)).send({ fullName: 'Alice' });
    const response = await request(app)
      .patch('/api/v1/profile/me')
      .set(as(ALICE))
      .send({ fullName: null });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ data: { fullName: null } });
  });

  it.each([
    ['id', { id: MALLORY }],
    ['email', { email: 'evil@example.test' }],
    ['role', { role: 'owner' }],
    ['organizationId', { organizationId: MALLORY }],
    ['membership', { membership: { role: 'owner' } }],
    ['createdAt', { createdAt: '2000-01-01' }],
    ['password', { password: 'hunter2' }],
    ['app_metadata', { app_metadata: { role: 'service_role' } }],
  ])('rejects the protected field %s and changes nothing', async (_field, extra) => {
    const { app, profiles } = setup();
    const response = await request(app)
      .patch('/api/v1/profile/me')
      .set(as(ALICE))
      .send({ fullName: 'Ok', ...extra });
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    expect(profiles.rows.get(ALICE)?.fullName).toBeNull();
    expect(JSON.stringify(response.body)).not.toContain('hunter2');
  });

  it.each([
    ['empty body', {}],
    ['blank name', { fullName: '   ' }],
    ['overlong name', { fullName: 'x'.repeat(201) }],
    ['control characters', { fullName: 'a\u0007b' }],
    ['non-string name', { fullName: 5 }],
    ['http avatar', { avatarUrl: 'http://example.com/a.png' }],
    ['javascript avatar', { avatarUrl: 'javascript:alert(1)' }],
    ['data avatar', { avatarUrl: 'data:text/html,<script>' }],
    ['avatar with whitespace', { avatarUrl: 'https://example.com/a b.png' }],
    ['overlong avatar', { avatarUrl: `https://example.com/${'a'.repeat(2100)}` }],
  ])('rejects %s with 400', async (_label, body) => {
    const { app } = setup();
    expect((await request(app).patch('/api/v1/profile/me').set(as(ALICE)).send(body)).status).toBe(
      400,
    );
  });

  it('cannot update another user: the target is always the verified caller', async () => {
    const { app, profiles } = setup();
    await request(app)
      .patch(`/api/v1/profile/me?id=${ALICE}`)
      .set({ ...as(MALLORY), 'X-User-Id': ALICE })
      .send({ fullName: 'Mallory' });
    expect(profiles.rows.get(ALICE)?.fullName).toBeNull();
    expect(profiles.rows.get(MALLORY)?.fullName).toBe('Mallory');
    expect(profiles.calls.every((call) => call.userId === MALLORY)).toBe(true);
  });
});
