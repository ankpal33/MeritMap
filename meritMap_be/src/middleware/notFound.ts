import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError.js';

/** Forwards unmatched routes to the error handler as a consistent JSON 404. */
export function notFound(_req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError({
      status: 404,
      code: 'NOT_FOUND',
      message: 'Resource not found.',
    }),
  );
}
