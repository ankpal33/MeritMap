import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

declare module 'express-serve-static-core' {
  interface Request {
    /** Server-validated request correlation ID. Always set by `requestId`. */
    id: string;
  }
}

export const REQUEST_ID_HEADER = 'X-Request-ID';

/** 8-64 characters from a conservative set. Rejects whitespace, control characters and separators. */
const VALID_REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/;

function resolveRequestId(incoming: string | undefined): string {
  if (incoming !== undefined && VALID_REQUEST_ID.test(incoming)) {
    return incoming;
  }
  return randomUUID();
}

/**
 * Assigns every request a correlation ID.
 * A client-supplied `X-Request-ID` is honoured only if it passes strict length and character
 * validation; otherwise a fresh `crypto.randomUUID()` is generated.
 */
export function requestId(req: Request, res: Response, next: NextFunction): void {
  req.id = resolveRequestId(req.header(REQUEST_ID_HEADER));
  res.setHeader(REQUEST_ID_HEADER, req.id);
  next();
}
