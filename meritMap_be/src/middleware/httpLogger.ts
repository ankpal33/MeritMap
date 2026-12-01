import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { Logger } from '../config/logger.js';

/**
 * Returns the matched route PATTERN (for example `/api/v1/health`), never the raw URL.
 * Raw URLs can contain tokens in the path or query string, so they are never logged.
 */
function routePattern(req: Request): string {
  const route: unknown = req.route;
  if (typeof route === 'object' && route !== null && 'path' in route) {
    const path = route.path;
    if (typeof path === 'string') {
      return path === '/' ? req.baseUrl || '/' : `${req.baseUrl}${path}`;
    }
  }
  return '[unmatched]';
}

/**
 * One structured log line per request: method, route pattern, status, duration, request ID.
 *
 * Deliberately NOT logged: request or response bodies, headers (Authorization, Cookie, ...),
 * query strings, raw URLs and client IP addresses.
 */
export function createHttpLogger(logger: Logger): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const startedAt = process.hrtime.bigint();

    const log = (aborted: boolean): void => {
      const durationMs = Math.round(Number(process.hrtime.bigint() - startedAt) / 1e4) / 100;
      const fields = {
        requestId: req.id,
        method: req.method,
        route: routePattern(req),
        statusCode: res.statusCode,
        durationMs,
      };

      if (aborted) {
        logger.warn(fields, 'request aborted before response completed');
      } else if (res.statusCode >= 500) {
        logger.error(fields, 'request completed');
      } else if (res.statusCode >= 400) {
        logger.warn(fields, 'request completed');
      } else {
        logger.info(fields, 'request completed');
      }
    };

    res.once('finish', () => {
      log(false);
    });
    res.once('close', () => {
      if (!res.writableFinished) {
        log(true);
      }
    });

    next();
  };
}
