import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createAuthenticate, extractBearerToken } from '../src/modules/auth/authenticate.js';
import { requireAuth } from '../src/modules/auth/auth.types.js';
import { createSupabaseTokenVerifier } from '../src/modules/auth/tokenVerifier.js';
import { buildTestApp } from './helpers.js';
import {
  ISSUER,
  TEST_PUBLISHABLE_KEY,
  TEST_SUPABASE_URL,
  createTestKey,
  fakeSupabaseFetch,
  signJwt,
  validClaims,
} from './support/jwt.js';

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

const key = createTestKey('test-key-1');
const attackerKey = createTestKey('test-key-1'); // same kid, different key material

/**
 * auth-js caches the JWKS in a PROCESS-GLOBAL map keyed by project URL. Tests that need a cold
 * cache therefore use their own project URL (and matching issuer) instead of the shared one.
 */
function setup(options: { jwksStatus?: number; url?: string; keys?: (typeof key)[] } = {}) {
  const supabase = fakeSupabaseFetch(options.keys ?? [key], options);
  const verifier = createSupabaseTokenVerifier(
    { url: options.url ?? TEST_SUPABASE_URL, publishableKey: TEST_PUBLISHABLE_KEY },
    { fetch: supabase.fetch },
  );
  const { app, logs } = buildTestApp({
    routers: [
      (() => {
        const router = express.Router();
        router.get('/whoami', createAuthenticate(verifier), (req, res) => {
          const auth = requireAuth(req);
          res.json({ userId: auth.userId, email: auth.email, keys: Object.keys(auth).sort() });
        });
        router.post('/echo', createAuthenticate(verifier), (req, res) => {
          res.json({ userId: requireAuth(req).userId });
        });
        return router;
      })(),
    ],
  });
  return { app, logs, supabase };
}

const bearer = (token: string) => `Bearer ${token}`;

describe('extractBearerToken', () => {
  it.each([
    ['Bearer abc.def.ghi', 'abc.def.ghi'],
    ['bearer abc.def.ghi', 'abc.def.ghi'],
    ['BEARER abc.def.ghi', 'abc.def.ghi'],
  ])('accepts %s', (header, token) => {
    expect(extractBearerToken(header)).toBe(token);
  });

  it.each([
    undefined,
    '',
    'Bearer',
    'Bearer ',
    'Basic dXNlcjpwYXNz',
    'Bearer a b',
    'Bearer a.b.c extra',
    'Token a.b.c',
    'a.b.c',
    `Bearer ${'a'.repeat(5000)}`,
    'Bearer a\r\nX-Injected: 1',
  ])('rejects %j', (header) => {
    expect(extractBearerToken(header)).toBeUndefined();
  });
});

describe('authenticate: rejections (all 401, uniform response)', () => {
  const expectUnauthenticated = (response: {
    status: number;
    body: unknown;
    headers: Record<string, unknown>;
  }) => {
    expect(response.status).toBe(401);
    expect(response.headers['www-authenticate']).toBe('Bearer');
    expect(response.body).toMatchObject({
      error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' },
    });
  };

  it('rejects a missing Authorization header', async () => {
    const { app } = setup();
    expectUnauthenticated(await request(app).get('/api/v1/whoami'));
  });

  it('rejects a non-Bearer scheme', async () => {
    const { app } = setup();
    expectUnauthenticated(
      await request(app).get('/api/v1/whoami').set('Authorization', 'Basic dXNlcjpwYXNz'),
    );
  });

  it.each(['not-a-jwt', 'a.b', 'a.b.c', '....', 'eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.'])(
    'rejects the malformed token %j',
    async (token) => {
      const { app } = setup();
      expectUnauthenticated(
        await request(app).get('/api/v1/whoami').set('Authorization', bearer(token)),
      );
    },
  );

  describe('structurally malformed tokens (getClaims throws on these)', () => {
    const b64 = (value: string | Buffer): string => Buffer.from(value).toString('base64url');
    const goodHeader = b64(JSON.stringify({ alg: 'ES256', typ: 'JWT', kid: 'test-key-1' }));
    const goodPayload = b64(JSON.stringify(validClaims(USER)));
    const sig = b64('sig');

    it.each([
      ['non-JSON header', `${b64('notjson')}.${goodPayload}.${sig}`],
      ['non-JSON payload', `${goodHeader}.${b64('notjson')}.${sig}`],
      ['invalid UTF-8 payload', `${goodHeader}.${b64(Buffer.from([0xff, 0xfe, 0xfd]))}.${sig}`],
      ['array header', `${b64('[1]')}.${goodPayload}.${sig}`],
      ['array payload', `${goodHeader}.${b64('[1]')}.${sig}`],
      ['null payload', `${goodHeader}.${b64('null')}.${sig}`],
      ['string payload', `${goodHeader}.${b64('"x"')}.${sig}`],
      ['abc.def.ghi (decodes to invalid UTF-8)', 'abc.def.ghi'],
    ])('returns 401, not 503, and no error-level log, for %s', async (_label, token) => {
      const { app, logs } = setup();
      const response = await request(app).get('/api/v1/whoami').set('Authorization', bearer(token));
      expectUnauthenticated(response);
      expect(logs.lines().filter((line) => line.level === 50)).toEqual([]);
    });
  });

  it('rejects a token with a forged signature (same kid, attacker key)', async () => {
    const { app } = setup();
    const forged = signJwt(attackerKey, validClaims(USER));
    expectUnauthenticated(
      await request(app).get('/api/v1/whoami').set('Authorization', bearer(forged)),
    );
  });

  it('rejects a token whose payload was altered after signing', async () => {
    const { app } = setup();
    const [head, , signature] = signJwt(key, validClaims(USER)).split('.');
    const tamperedBody = Buffer.from(JSON.stringify(validClaims(OTHER))).toString('base64url');
    expectUnauthenticated(
      await request(app)
        .get('/api/v1/whoami')
        .set('Authorization', bearer(`${head ?? ''}.${tamperedBody}.${signature ?? ''}`)),
    );
  });

  it('rejects an alg=none token', async () => {
    const { app } = setup();
    const head = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT', kid: key.kid })).toString(
      'base64url',
    );
    const body = Buffer.from(JSON.stringify(validClaims(USER))).toString('base64url');
    expectUnauthenticated(
      await request(app)
        .get('/api/v1/whoami')
        .set('Authorization', bearer(`${head}.${body}.x`)),
    );
  });

  it('rejects an expired token', async () => {
    const { app } = setup();
    const expired = signJwt(key, validClaims(USER, { exp: Math.floor(Date.now() / 1000) - 60 }));
    expectUnauthenticated(
      await request(app).get('/api/v1/whoami').set('Authorization', bearer(expired)),
    );
  });

  it('rejects a token with no exp claim', async () => {
    const { app } = setup();
    const noExp = validClaims(USER);
    delete noExp.exp;
    expectUnauthenticated(
      await request(app)
        .get('/api/v1/whoami')
        .set('Authorization', bearer(signJwt(key, noExp))),
    );
  });

  it.each([
    ['wrong issuer (another project)', { iss: 'https://other.supabase.co/auth/v1' }],
    ['wrong audience', { aud: 'something-else' }],
    ['anon role (publishable key used as a bearer)', { role: 'anon' }],
    ['service_role', { role: 'service_role' }],
    ['anonymous sign-in user', { is_anonymous: true }],
    ['non-UUID subject', { sub: 'admin' }],
    ['missing subject', { sub: undefined }],
  ])('rejects a validly SIGNED token with %s', async (_label, overrides) => {
    const { app } = setup();
    const token = signJwt(key, validClaims(USER, overrides));
    expectUnauthenticated(
      await request(app).get('/api/v1/whoami').set('Authorization', bearer(token)),
    );
  });

  it('rejects a token signed by an unknown key id', async () => {
    const url = 'https://unknownkid.supabase.co';
    const { app } = setup({ url });
    const stranger = createTestKey('unknown-kid');
    const token = signJwt(stranger, validClaims(USER, { iss: `${url}/auth/v1` }));
    expectUnauthenticated(
      await request(app).get('/api/v1/whoami').set('Authorization', bearer(token)),
    );
  });

  it('fails closed with 503 (not 200, not 401) when verification is unavailable', async () => {
    const url = 'https://jwksdown.supabase.co';
    const { app } = setup({ jwksStatus: 503, url });
    const response = await request(app)
      .get('/api/v1/whoami')
      .set('Authorization', bearer(signJwt(key, validClaims(USER, { iss: `${url}/auth/v1` }))));
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ error: { code: 'AUTH_UNAVAILABLE' } });
    expect(JSON.stringify(response.body)).not.toMatch(/jwks|supabase|fetch/i);
  });
});

describe('authenticate: verified identity', () => {
  it('attaches the verified user id and claims for a valid token', async () => {
    const { app } = setup();
    const token = signJwt(key, validClaims(USER, { email: 'alice@example.test' }));

    const response = await request(app).get('/api/v1/whoami').set('Authorization', bearer(token));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ userId: USER, email: 'alice@example.test' });
  });

  it('exposes no enumerable token field on the auth context', async () => {
    const { app } = setup();
    const response = await request(app)
      .get('/api/v1/whoami')
      .set('Authorization', bearer(signJwt(key, validClaims(USER))));
    expect((response.body as { keys: string[] }).keys).toEqual([
      'email',
      'expiresAt',
      'sessionId',
      'userId',
    ]);
  });

  it('ignores client-supplied user ids in the body, query, params and headers', async () => {
    const { app } = setup();
    const token = signJwt(key, validClaims(USER));

    const response = await request(app)
      .post(`/api/v1/echo?userId=${OTHER}&user_id=${OTHER}`)
      .set('Authorization', bearer(token))
      .set('X-User-Id', OTHER)
      .set('X-Role', 'owner')
      .send({ userId: OTHER, user_id: OTHER, role: 'owner', organizationId: OTHER });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: USER });
  });

  it('verifies the signature locally against the JWKS (no per-request call to the Auth server)', async () => {
    const { app, supabase } = setup();
    const token = signJwt(key, validClaims(USER));
    await request(app).get('/api/v1/whoami').set('Authorization', bearer(token));
    await request(app).get('/api/v1/whoami').set('Authorization', bearer(token));
    expect(supabase.requests.every((path) => path === '/auth/v1/.well-known/jwks.json')).toBe(true);
  });

  it('lower-cases the user id so identity comparison is canonical', async () => {
    const { app } = setup();
    const upper = USER.toUpperCase();
    const response = await request(app)
      .get('/api/v1/whoami')
      .set('Authorization', bearer(signJwt(key, validClaims(upper))));
    expect(response.body).toMatchObject({ userId: USER });
  });
});

describe('authenticate: logging', () => {
  it('never writes the token, the Authorization header or the issuer to the logs', async () => {
    const { app, logs } = setup();
    const good = signJwt(key, validClaims(USER));
    const bad = signJwt(attackerKey, validClaims(USER));

    await request(app).get('/api/v1/whoami').set('Authorization', bearer(good));
    await request(app).get('/api/v1/whoami').set('Authorization', bearer(bad));
    await request(app).get('/api/v1/whoami').set('Authorization', bearer('garbage'));

    const text = logs.text();
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toContain(good);
    expect(text).not.toContain(bad);
    expect(text).not.toContain(good.split('.')[1] ?? 'x');
    expect(text.toLowerCase()).not.toContain('bearer ');
    expect(text).not.toContain(TEST_PUBLISHABLE_KEY);
    expect(text).not.toContain(ISSUER);
  });
});
