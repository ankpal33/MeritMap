import cors from 'cors';
import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';

/**
 * Explicit-allowlist CORS.
 *
 * - Only exact, configured origins are allowed. There is no wildcard and no origin reflection.
 * - A request from any other origin is rejected with 403 (including preflights).
 * - Requests with no `Origin` header (curl, server-to-server, same-origin) are not CORS requests
 *   and are passed through without CORS headers.
 * - `Authorization` is allowed so the browser can send its Supabase access token as a Bearer
 *   header. Credentialed CORS stays disabled: no cookies are used, so the browser never attaches
 *   ambient credentials and CSRF is not applicable to this token-in-header design.
 */
export function createCorsMiddleware(allowedOrigins: readonly string[]): RequestHandler {
  const allowed: ReadonlySet<string> = new Set(allowedOrigins);

  return cors({
    origin(origin, callback) {
      if (origin === undefined) {
        callback(null, false);
        return;
      }
      if (allowed.has(origin)) {
        callback(null, origin);
        return;
      }
      callback(
        new AppError({
          status: 403,
          code: 'CORS_ORIGIN_NOT_ALLOWED',
          message: 'Origin is not allowed',
        }),
      );
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Request-ID'],
    exposedHeaders: ['X-Request-ID', 'RateLimit', 'RateLimit-Policy', 'Retry-After'],
    credentials: false,
    maxAge: 600,
    optionsSuccessStatus: 204,
  });
}
