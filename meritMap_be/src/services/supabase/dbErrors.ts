import { AppError } from '../../utils/AppError.js';

/** The subset of a PostgREST error this application relies on. */
export interface DbError {
  readonly code?: string | undefined;
  readonly message?: string | undefined;
}

/**
 * Maps a database/PostgREST error to a safe, public AppError.
 *
 * The original error is attached as `cause` (logged server-side, never serialized). Messages are
 * fixed strings: constraint names, SQL text, hints and Supabase internals are never exposed.
 */
export function mapDbError(error: DbError, context: string): AppError {
  switch (error.code) {
    case '23505':
      return new AppError({
        status: 409,
        code: 'CONFLICT',
        message: 'The resource already exists.',
        cause: error,
      });
    case '40001':
      return new AppError({
        status: 409,
        code: 'CONFLICT',
        message: 'Resource has been modified by another user. Please refresh and try again.',
        cause: error,
      });
    case '22000':
    case '22023':
    case '23514':
    case '22001':
      return new AppError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        cause: error,
      });
    case 'P0002':
      return new AppError({
        status: 404,
        code: 'NOT_FOUND',
        message: 'The requested resource was not found.',
        cause: error,
      });
    case '28000':
    case 'PGRST301':
    case 'PGRST303':
      return new AppError({
        status: 401,
        code: 'UNAUTHENTICATED',
        message: 'Authentication required.',
        cause: error,
      });
    case '42501':
      return new AppError({
        status: 403,
        code: 'FORBIDDEN',
        message: 'You do not have permission to perform this action.',
        cause: error,
      });
    default:
      return new AppError({
        status: 500,
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred.',
        cause: Object.assign(new Error(`Database operation failed: ${context}`), {
          dbCode: error.code,
          dbMessage: error.message,
        }),
      });
  }
}
