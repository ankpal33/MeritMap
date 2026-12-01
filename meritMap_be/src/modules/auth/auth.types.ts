import type { Request } from 'express';
import { AppError } from '../../utils/AppError.js';

/**
 * The verified identity of the caller. Created ONLY by the `authenticate` middleware, after a
 * token has been cryptographically verified (or confirmed by the Supabase Auth server).
 *
 * `accessToken` is non-enumerable so the context cannot leak through JSON serialization,
 * object spreading, `util.inspect` or accidental logging. Read it explicitly when building a
 * user-scoped database client.
 */
export interface AuthContext {
  readonly userId: string;
  readonly email: string | undefined;
  readonly sessionId: string | undefined;
  /** Token expiry, seconds since the Unix epoch. */
  readonly expiresAt: number;
  readonly accessToken: string;
}

/** Identity extracted from a verified token. Carries no token material. */
export interface VerifiedIdentity {
  readonly userId: string;
  readonly email: string | undefined;
  readonly sessionId: string | undefined;
  readonly expiresAt: number;
}

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by `authenticate` once the bearer token has been verified. Never set from client input. */
    auth?: AuthContext;
  }
}

export function createAuthContext(identity: VerifiedIdentity, accessToken: string): AuthContext {
  const context = {
    userId: identity.userId,
    email: identity.email,
    sessionId: identity.sessionId,
    expiresAt: identity.expiresAt,
  };
  Object.defineProperty(context, 'accessToken', {
    value: accessToken,
    enumerable: false,
    writable: false,
    configurable: false,
  });
  return Object.freeze(context) as AuthContext;
}

/**
 * Returns the verified caller. Route handlers behind `authenticate` call this instead of
 * reading `req.auth` directly; it fails closed if the middleware was ever left off a route.
 */
export function requireAuth(req: Request): AuthContext {
  if (req.auth === undefined) {
    throw new AppError({
      status: 401,
      code: 'UNAUTHENTICATED',
      message: 'Authentication required.',
    });
  }
  return req.auth;
}
