import { generateKeyPairSync, createSign, type KeyObject } from 'node:crypto';

/**
 * Test-only JWT signing with a locally generated ES256 key. The matching public key is served as
 * a JWKS by `fakeSupabaseFetch`, so the production verifier performs REAL signature verification.
 * Nothing here is a credential: the keys exist only in memory for the duration of a test run.
 */
export const TEST_SUPABASE_URL = 'https://testproject.supabase.co';
export const TEST_PUBLISHABLE_KEY = 'sb_publishable_TEST_ONLY_not_a_real_key_0000';
export const ISSUER = `${TEST_SUPABASE_URL}/auth/v1`;

const b64url = (input: Buffer | string): string => Buffer.from(input).toString('base64url');

export interface TestKey {
  readonly kid: string;
  readonly privateKey: KeyObject;
  readonly jwk: Record<string, unknown>;
}

export function createTestKey(kid: string): TestKey {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = {
    ...publicKey.export({ format: 'jwk' }),
    kid,
    alg: 'ES256',
    use: 'sig',
    key_ops: ['verify'],
  };
  return { kid, privateKey, jwk };
}

export type Claims = Record<string, unknown>;

export function validClaims(userId: string, overrides: Claims = {}): Claims {
  const now = Math.floor(Date.now() / 1000);
  return {
    iss: ISSUER,
    sub: userId,
    aud: 'authenticated',
    role: 'authenticated',
    email: 'user@example.test',
    session_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    is_anonymous: false,
    iat: now - 10,
    exp: now + 3600,
    ...overrides,
  };
}

export function signJwt(key: TestKey, claims: Claims, header: Claims = {}): string {
  const head = b64url(JSON.stringify({ alg: 'ES256', typ: 'JWT', kid: key.kid, ...header }));
  const body = b64url(JSON.stringify(claims));
  const signature = createSign('SHA256')
    .update(`${head}.${body}`)
    .sign({ key: key.privateKey, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64url(signature)}`;
}

export interface FakeSupabase {
  readonly fetch: typeof fetch;
  /** Every URL requested (path only) - lets tests assert what was and was not called. */
  readonly requests: string[];
}

/**
 * Serves the JWKS endpoint. `/auth/v1/user` (the Auth-server fallback used when a token's key id
 * is not in the JWKS) answers 401, as the real Auth server does for a token it did not issue.
 * Anything else is recorded and answered with 500.
 */
export function fakeSupabaseFetch(
  keys: readonly TestKey[],
  options: { jwksStatus?: number } = {},
): FakeSupabase {
  const requests: string[] = [];
  const impl: typeof fetch = (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    requests.push(url.pathname);
    if (url.pathname === '/auth/v1/.well-known/jwks.json') {
      const status = options.jwksStatus ?? 200;
      return Promise.resolve(
        new Response(JSON.stringify({ keys: keys.map((key) => key.jwk) }), {
          status,
          headers: { 'content-type': 'application/json' },
        }),
      );
    }
    if (url.pathname === '/auth/v1/user') {
      return Promise.resolve(
        new Response(JSON.stringify({ code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
      );
    }
    return Promise.resolve(new Response('{}', { status: 500 }));
  };
  return { fetch: impl, requests };
}
