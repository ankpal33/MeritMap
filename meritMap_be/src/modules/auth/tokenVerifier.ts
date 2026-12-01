import { createClient } from '@supabase/supabase-js';
import type { SupabaseConfig } from '../../config/env.js';
import type { VerifiedIdentity } from './auth.types.js';

export type VerificationFailure = 'invalid' | 'unavailable';

/**
 * Thrown when a token cannot be accepted.
 * - `invalid`: the token is malformed, forged, expired or not meant for this project (HTTP 401).
 * - `unavailable`: verification could not be completed, e.g. Supabase Auth is unreachable
 *   (HTTP 503). The request is rejected: verification fails closed.
 */
export class TokenVerificationError extends Error {
  readonly failure: VerificationFailure;

  constructor(failure: VerificationFailure, options?: { cause?: unknown }) {
    super(`Token verification failed: ${failure}`, options);
    this.name = 'TokenVerificationError';
    this.failure = failure;
  }
}

export interface TokenVerifier {
  /** Resolves with the verified identity, or rejects with `TokenVerificationError`. */
  verify(accessToken: string): Promise<VerifiedIdentity>;
}

export interface TokenVerifierOptions {
  /** Test seam: replaces the network `fetch` used for JWKS / Auth-server calls. */
  readonly fetch?: typeof fetch;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const COMPACT_JWT = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
export const MAX_TOKEN_LENGTH = 4096;

interface RawClaims {
  readonly sub?: unknown;
  readonly aud?: unknown;
  readonly iss?: unknown;
  readonly role?: unknown;
  readonly exp?: unknown;
  readonly email?: unknown;
  readonly session_id?: unknown;
  readonly is_anonymous?: unknown;
}

const UTF8_STRICT = new TextDecoder('utf-8', { fatal: true });

function isJsonObjectSegment(segment: string): boolean {
  try {
    const parsed: unknown = JSON.parse(UTF8_STRICT.decode(Buffer.from(segment, 'base64url')));
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
  } catch {
    return false;
  }
}

/**
 * Cheap structural pre-check: the header and payload must be base64url-encoded UTF-8 JSON
 * objects. `getClaims()` THROWS (rather than returning an error) on anything else, which would
 * otherwise be indistinguishable from an outage. This only rejects malformed input early; it never
 * trusts the contents, and a token that passes still goes through full verification.
 */
function isWellFormedJwt(token: string): boolean {
  const [header, payload] = token.split('.');
  return (
    header !== undefined &&
    payload !== undefined &&
    isJsonObjectSegment(header) &&
    isJsonObjectSegment(payload)
  );
}

function isRetryable(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return true;
  const { name, status } = error as { name?: unknown; status?: unknown };
  if (name === 'AuthRetryableFetchError') return true;
  return typeof status === 'number' && status >= 500;
}

/**
 * Applies this application's own acceptance rules to claims that Supabase has ALREADY verified.
 * The signature/expiry check is never skipped; these checks add project, audience and
 * account-type constraints on top of it.
 */
function toIdentity(claims: RawClaims, expectedIssuer: string): VerifiedIdentity {
  const audience = claims.aud;
  const audienceOk = Array.isArray(audience)
    ? audience.includes('authenticated')
    : audience === 'authenticated';

  if (
    typeof claims.sub !== 'string' ||
    !UUID.test(claims.sub) ||
    typeof claims.exp !== 'number' ||
    claims.iss !== expectedIssuer ||
    !audienceOk ||
    claims.role !== 'authenticated' || // rejects the anon key, service-role keys and custom roles
    claims.is_anonymous === true // anonymous sign-ins are not valid MeritMap users
  ) {
    throw new TokenVerificationError('invalid');
  }

  return {
    userId: claims.sub.toLowerCase(),
    email: typeof claims.email === 'string' ? claims.email : undefined,
    sessionId: typeof claims.session_id === 'string' ? claims.session_id : undefined,
    expiresAt: claims.exp,
  };
}

/**
 * Verifies Supabase access tokens with `auth.getClaims()`:
 * - Asymmetric signing keys (ES256/RS256): the signature is verified locally with WebCrypto
 *   against the project's JWKS (`/auth/v1/.well-known/jwks.json`, cached by the client).
 * - Legacy shared-secret (HS256) projects: the client transparently confirms the token with the
 *   Supabase Auth server (`getUser`). The shared JWT secret is never needed or handled here.
 *
 * Expired tokens are always rejected. A decoded-but-unverified payload is never trusted.
 * No custom JWT cryptography is implemented.
 */
export function createSupabaseTokenVerifier(
  config: SupabaseConfig,
  options: TokenVerifierOptions = {},
): TokenVerifier {
  const client = createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    ...(options.fetch === undefined ? {} : { global: { fetch: options.fetch } }),
  });
  const expectedIssuer = `${config.url}/auth/v1`;

  return {
    async verify(accessToken: string): Promise<VerifiedIdentity> {
      if (
        accessToken.length > MAX_TOKEN_LENGTH ||
        !COMPACT_JWT.test(accessToken) ||
        !isWellFormedJwt(accessToken)
      ) {
        throw new TokenVerificationError('invalid');
      }

      let result: Awaited<ReturnType<typeof client.auth.getClaims>>;
      try {
        result = await client.auth.getClaims(accessToken);
      } catch (error) {
        throw new TokenVerificationError('unavailable', { cause: error });
      }

      if (result.error !== null) {
        throw new TokenVerificationError(isRetryable(result.error) ? 'unavailable' : 'invalid', {
          cause: result.error,
        });
      }

      if (result.data === null) {
        throw new TokenVerificationError('invalid');
      }
      return toIdentity(result.data.claims, expectedIssuer);
    },
  };
}
