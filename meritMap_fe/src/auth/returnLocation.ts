/** Where to send a user after authentication when no valid return location was preserved. */
export const DEFAULT_AUTHENTICATED_PATH = '/dashboard';

/** The location object stored in router state when a guard redirects to the login page. */
export interface ReturnLocation {
  readonly pathname: string;
  readonly search: string;
  readonly hash: string;
}

const AUTH_PATH = /^\/(login|signup)(\/|$)/;

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

/**
 * Resolve the in-app path to return to after login, from untrusted router state.
 *
 * Only same-origin, absolute in-app paths are accepted (a single leading "/", no "//", no
 * backslashes, no control characters), so the value can never be used as an open redirect. The auth
 * pages themselves are never a valid destination (it would loop). Anything else falls back to
 * {@link DEFAULT_AUTHENTICATED_PATH}.
 */
export function resolveReturnPath(state: unknown): string {
  if (typeof state !== 'object' || state === null) return DEFAULT_AUTHENTICATED_PATH;
  const from: unknown = (state as { from?: unknown }).from;
  if (typeof from !== 'object' || from === null) return DEFAULT_AUTHENTICATED_PATH;

  const { pathname, search, hash } = from as Record<string, unknown>;
  if (!isString(pathname)) return DEFAULT_AUTHENTICATED_PATH;
  const safeSearch = isString(search) ? search : '';
  const safeHash = isString(hash) ? hash : '';

  const isSafePath =
    pathname.startsWith('/') &&
    !pathname.startsWith('//') &&
    !AUTH_PATH.test(pathname) &&
    // eslint-disable-next-line no-control-regex
    !/[\\\u0000-\u001f]/.test(pathname + safeSearch + safeHash) &&
    (safeSearch === '' || safeSearch.startsWith('?')) &&
    (safeHash === '' || safeHash.startsWith('#'));

  return isSafePath ? `${pathname}${safeSearch}${safeHash}` : DEFAULT_AUTHENTICATED_PATH;
}
