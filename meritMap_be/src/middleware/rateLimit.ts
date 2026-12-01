import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

export interface RateLimitOptions {
  readonly windowMs: number;
  readonly limit: number;
}

/** Conservative initial limit: 120 requests per client IP per minute across the API. */
export const DEFAULT_API_RATE_LIMIT: RateLimitOptions = { windowMs: 60_000, limit: 120 };

/**
 * Initial API rate limiter.
 *
 * LIMITATION: this uses express-rate-limit's default in-memory store. Counters live in one
 * process, so it is only suitable for a single-instance development environment. It is NOT
 * sufficient for a multi-instance or otherwise distributed production deployment, which needs a
 * shared store. No `trust proxy` setting is configured, so the limiter keys on the direct socket
 * address; revisit when a deployment topology is chosen.
 */
export function createApiRateLimiter(
  options: RateLimitOptions = DEFAULT_API_RATE_LIMIT,
): RequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new AppError({
          status: 429,
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please try again later.',
        }),
      );
    },
  });
}
