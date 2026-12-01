/**
 * Safe, structured details that may be shown to API clients.
 * Never put secrets, stack traces, internal paths or raw upstream error text in here.
 */
export type ErrorDetails = Readonly<Record<string, unknown>>;

export interface AppErrorOptions {
  /** HTTP status code (400-599). */
  readonly status: number;
  /** Stable, machine-readable error code, e.g. `NOT_FOUND`. Part of the public API contract. */
  readonly code: string;
  /** Safe public message. It is returned to clients verbatim. */
  readonly message: string;
  /** Optional safe, structured details that are returned to clients. */
  readonly details?: ErrorDetails | undefined;
  /** Optional underlying error for internal diagnostics. Logged server-side, never serialized. */
  readonly cause?: unknown;
}

/**
 * Typed application error. `message`, `code`, `status` and `details` are public.
 * `cause` and `stack` are internal and are never included in API responses.
 */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetails | undefined;

  constructor(options: AppErrorOptions) {
    if (!Number.isInteger(options.status) || options.status < 400 || options.status > 599) {
      throw new RangeError('AppError status must be an HTTP error status between 400 and 599');
    }
    super(options.message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'AppError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
  }
}
