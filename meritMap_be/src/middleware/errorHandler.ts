import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { Logger } from '../config/logger.js';
import { AppError } from '../utils/AppError.js';
import { formatZodIssues, validationAppError } from './validate.js';

export interface ErrorResponseBody {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly requestId: string;
    readonly details?: unknown;
  };
}

export interface ErrorHandlerOptions {
  readonly logger: Logger;
  /** Reserved for future environment-specific behaviour. Internal details are never exposed. */
  readonly nodeEnv: 'development' | 'test' | 'production';
}

interface HttpishError {
  readonly status?: unknown;
  readonly type?: unknown;
}

/** Maps errors thrown by Express/body-parser (malformed JSON, oversized body) to safe AppErrors. */
function fromFrameworkError(error: unknown): AppError | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const { status, type } = error as HttpishError;

  if (type === 'entity.parse.failed') {
    return new AppError({
      status: 400,
      code: 'MALFORMED_REQUEST',
      message: 'Request body could not be parsed.',
      cause: error,
    });
  }
  if (type === 'entity.too.large' || status === 413) {
    return new AppError({
      status: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request body is too large.',
      cause: error,
    });
  }
  if (type === 'encoding.unsupported' || type === 'charset.unsupported' || status === 415) {
    return new AppError({
      status: 415,
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Unsupported request encoding.',
      cause: error,
    });
  }
  return undefined;
}

function normalize(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) {
    return validationAppError(formatZodIssues(error, 'request'));
  }
  return (
    fromFrameworkError(error) ??
    new AppError({
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
      cause: error,
    })
  );
}

/**
 * Central error handler. The response body is built ONLY from the public fields of an AppError
 * (code, message, details) plus the request ID. Stack traces, causes and unexpected error
 * messages are logged server-side and are never sent to clients, in any environment.
 */
export function createErrorHandler(options: ErrorHandlerOptions): ErrorRequestHandler {
  const { logger } = options;

  return (error: unknown, req: Request, res: Response, next: NextFunction): void => {
    // If a response has already started we cannot send JSON; delegate so Express closes it.
    if (res.headersSent) {
      logger.error({ requestId: req.id, err: error }, 'error after response headers were sent');
      next(error);
      return;
    }

    const appError = normalize(error);

    if (appError.status >= 500) {
      logger.error({ requestId: req.id, code: appError.code, err: error }, 'request failed');
    } else {
      logger.warn(
        { requestId: req.id, code: appError.code, status: appError.status },
        'request rejected',
      );
    }

    const body: ErrorResponseBody = {
      error: {
        code: appError.code,
        message: appError.message,
        requestId: req.id,
        ...(appError.details === undefined ? {} : { details: appError.details }),
      },
    };

    res.status(appError.status).json(body);
  };
}
