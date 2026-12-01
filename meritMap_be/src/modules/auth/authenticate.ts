import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { createAuthContext } from './auth.types.js';
import { MAX_TOKEN_LENGTH, TokenVerificationError, type TokenVerifier } from './tokenVerifier.js';

/** `Authorization: Bearer <token>`; the scheme is case-insensitive, the token is one opaque word. */
const BEARER = /^Bearer ([A-Za-z0-9._~+/-]+=*)$/i;

function unauthenticated(res: Response, cause?: unknown): AppError {
  // RFC 6750: tell clients which scheme to use. The reason is deliberately NOT disclosed, so a
  // missing, malformed, forged and expired token are indistinguishable to the caller.
  res.setHeader('WWW-Authenticate', 'Bearer');
  return new AppError({
    status: 401,
    code: 'UNAUTHENTICATED',
    message: 'Authentication required.',
    ...(cause === undefined ? {} : { cause }),
  });
}

/** Returns the bearer token, or `undefined` when the header is absent or malformed. */
export function extractBearerToken(header: string | undefined): string | undefined {
  if (header === undefined || header.length > MAX_TOKEN_LENGTH + 16) return undefined;
  const token = BEARER.exec(header)?.[1];
  return token !== undefined && token.length <= MAX_TOKEN_LENGTH ? token : undefined;
}

/**
 * AUTHENTICATION only: establishes WHO is calling, from a verified Bearer token.
 *
 * - The identity comes exclusively from the verified token. Request bodies, query strings,
 *   params and other headers are never consulted, so a client cannot assert a user ID or role.
 * - The token is never logged. Failures yield a uniform 401 (or 503 if verification itself is
 *   unavailable; verification fails closed).
 * - Authorization (organization membership and role) is a separate concern, enforced by the
 *   database via RLS and by the services; it is deliberately not done here.
 */
export function createAuthenticate(verifier: TokenVerifier): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const token = extractBearerToken(req.headers.authorization);
    if (token === undefined) {
      next(unauthenticated(res));
      return;
    }

    verifier.verify(token).then(
      (identity) => {
        req.auth = createAuthContext(identity, token);
        next();
      },
      (error: unknown) => {
        if (error instanceof TokenVerificationError && error.failure === 'invalid') {
          next(unauthenticated(res, error));
          return;
        }
        next(
          new AppError({
            status: 503,
            code: 'AUTH_UNAVAILABLE',
            message: 'Authentication is temporarily unavailable.',
            cause: error,
          }),
        );
      },
    );
  };
}
