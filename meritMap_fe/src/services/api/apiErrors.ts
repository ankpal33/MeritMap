/**
 * Typed errors for the MeritMap API client.
 *
 * Safety rules:
 * - The message shown to the UI is chosen HERE from the HTTP status / client error code. A
 *   server-provided message is never forwarded, so raw internal text cannot reach the UI.
 * - Only a validated, bounded set of fields is kept from an error body (code, request id and
 *   field-level validation messages). The body itself is never retained, logged or attached.
 * - Nothing in this module logs.
 */

/** Errors raised on the client, before or without a usable HTTP response (`status` is 0). */
export type ClientErrorCode =
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'NOT_CONFIGURED'
  | 'INVALID_REQUEST'
  | 'INVALID_RESPONSE';

/** A field-level validation message from a backend 400 (`error.details.fields`). */
export interface ApiFieldError {
  readonly location: string;
  readonly path: string;
  readonly message: string;
}

export interface ApiErrorInit {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string | undefined;
  readonly fieldErrors?: readonly ApiFieldError[] | undefined;
}

const CLIENT_MESSAGES: Readonly<Record<ClientErrorCode, string>> = {
  NETWORK_ERROR: 'Could not reach the server. Check your connection and try again.',
  TIMEOUT: 'The server took too long to respond. Please try again.',
  NOT_CONFIGURED: 'The API is not configured for this environment.',
  INVALID_REQUEST: 'The request could not be sent.',
  INVALID_RESPONSE: 'The server sent an unexpected response.',
};

const STATUS_MESSAGES: Readonly<Record<number, string>> = {
  400: 'The request was not valid. Check the entered values and try again.',
  401: 'Your session is no longer valid. Please sign in again.',
  403: 'You do not have permission to do that.',
  404: 'The requested item was not found.',
  409: 'That already exists. Choose a different value and try again.',
  413: 'The request was too large.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'Something went wrong on the server. Please try again.',
  503: 'The service is temporarily unavailable. Please try again shortly.',
};

const GENERIC_CLIENT_ERROR = 'The request could not be completed.';
const GENERIC_SERVER_ERROR = 'Something went wrong on the server. Please try again.';

const CLIENT_CODES: ReadonlySet<string> = new Set(Object.keys(CLIENT_MESSAGES));

/** The predictable, UI-safe message for a status / code. */
export function messageFor(status: number, code: string): string {
  if (status === 0 && CLIENT_CODES.has(code)) {
    return CLIENT_MESSAGES[code as ClientErrorCode];
  }
  const known = STATUS_MESSAGES[status];
  if (known !== undefined) return known;
  return status >= 500 ? GENERIC_SERVER_ERROR : GENERIC_CLIENT_ERROR;
}

export class ApiError extends Error {
  /** HTTP status, or 0 when no HTTP response was received / usable. */
  readonly status: number;
  /** Backend error code (e.g. `VALIDATION_ERROR`) or a `ClientErrorCode`. */
  readonly code: string;
  /** Server request id for support/correlation, when the server supplied a valid one. */
  readonly requestId: string | undefined;
  /** Field-level validation messages (400 only); empty otherwise. */
  readonly fieldErrors: readonly ApiFieldError[];

  constructor(init: ApiErrorInit) {
    super(messageFor(init.status, init.code));
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.requestId = init.requestId;
    this.fieldErrors = init.fieldErrors ?? [];
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

// -- Client-side error factories --------------------------------------------------------------

const clientError = (code: ClientErrorCode): ApiError => new ApiError({ status: 0, code });

export const networkError = (): ApiError => clientError('NETWORK_ERROR');
export const timeoutError = (): ApiError => clientError('TIMEOUT');
export const notConfiguredError = (): ApiError => clientError('NOT_CONFIGURED');
export const invalidRequestError = (): ApiError => clientError('INVALID_REQUEST');
export const invalidResponseError = (): ApiError => clientError('INVALID_RESPONSE');

/** Terminal authentication failure after the one permitted refresh-and-retry. */
export const unauthenticatedError = (requestId?: string): ApiError =>
  new ApiError({ status: 401, code: 'UNAUTHENTICATED', requestId });

/**
 * The session could not be refreshed because the Auth service was unreachable (not because the
 * session was rejected). The session is left intact, so this is NOT reported as a 401.
 */
export const authUnavailableError = (): ApiError =>
  new ApiError({ status: 503, code: 'AUTH_UNAVAILABLE' });

// -- Parsing an error response ----------------------------------------------------------------

const ERROR_CODE = /^[A-Z][A-Z0-9_]{1,63}$/;
const REQUEST_ID = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_FIELD_ERRORS = 20;
const MAX_TEXT = 200;

function asObject(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function safeRequestId(value: unknown): string | undefined {
  return typeof value === 'string' && REQUEST_ID.test(value) ? value : undefined;
}

function parseFieldErrors(details: unknown): ApiFieldError[] {
  const fields = asObject(details)?.fields;
  if (!Array.isArray(fields)) return [];
  const result: ApiFieldError[] = [];
  for (const entry of fields as unknown[]) {
    const item = asObject(entry);
    if (
      item !== undefined &&
      typeof item.location === 'string' &&
      typeof item.path === 'string' &&
      typeof item.message === 'string'
    ) {
      result.push({
        location: item.location.slice(0, 20),
        path: item.path.slice(0, MAX_TEXT),
        message: item.message.slice(0, MAX_TEXT),
      });
    }
    if (result.length >= MAX_FIELD_ERRORS) break;
  }
  return result;
}

/**
 * Builds an ApiError from a non-2xx response. Safe for any body: JSON in the documented
 * `{ error: { code, message, requestId, details? } }` shape, an HTML page from a proxy, an empty
 * body, or garbage. Only the validated fields above are read; the body is then discarded.
 */
export function apiErrorFromResponse(
  status: number,
  bodyText: string,
  headerRequestId: string | null,
): ApiError {
  let error: Record<string, unknown> | undefined;
  try {
    error = asObject(asObject(JSON.parse(bodyText))?.error);
  } catch {
    error = undefined;
  }

  const code =
    typeof error?.code === 'string' && ERROR_CODE.test(error.code) ? error.code : 'UNKNOWN_ERROR';

  return new ApiError({
    status,
    code,
    requestId: safeRequestId(error?.requestId) ?? safeRequestId(headerRequestId),
    fieldErrors: status === 400 ? parseFieldErrors(error?.details) : [],
  });
}
