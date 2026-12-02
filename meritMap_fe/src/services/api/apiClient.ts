import { isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient } from '../supabase/supabaseClient';
import {
  ApiError,
  apiErrorFromResponse,
  authUnavailableError,
  invalidRequestError,
  invalidResponseError,
  networkError,
  notConfiguredError,
  timeoutError,
  unauthenticatedError,
} from './apiErrors';

/**
 * Authenticated client for the MeritMap Express API (`/api/v1`).
 *
 * Token handling
 * - The access token is read from the Supabase client's session AT REQUEST TIME, every time. It
 *   is never cached, stored or logged by this module.
 * - Sent as `Authorization: Bearer <token>`. No cookies (`credentials: 'omit'`).
 *
 * 401 handling (at most ONE refresh and ONE retry per original request)
 * 1. A 401 means the backend rejected the token before running any handler, so retrying a
 *    POST/PATCH after it cannot duplicate a side effect. No other status is ever retried.
 * 2. Concurrent 401s share ONE in-flight refresh. A request whose 401 arrives after another
 *    request already refreshed notices that the session now holds a different token and simply
 *    retries with it, so a burst of failures cannot cause a refresh storm.
 * 3. Session rejected for good, or the retry is still 401: sign out the LOCAL session and fail
 *    with an unauthenticated ApiError. Auth service merely unreachable: the session is kept and
 *    a 503 ApiError is raised, because an outage must not log the user out.
 *
 * Deadlock rule: never call this client from inside an `onAuthStateChange` callback. supabase-js
 * awaits those callbacks while holding its internal lock, and this client calls back into it.
 * (AuthProvider's callback only sets React state, so it is safe.)
 *
 * Nothing in this module logs.
 */

export const DEFAULT_TIMEOUT_MS = 15_000;
const AUTH_OPERATION_TIMEOUT_MS = 10_000;
const MAX_ERROR_BODY_CHARS = 65_536;
const LOCAL_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);
const TIMED_OUT = Symbol('timed-out');

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT';

export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  patch<T>(path: string, body?: unknown): Promise<T>;
  put<T>(path: string, body?: unknown): Promise<T>;
}

export interface ApiClientDeps {
  /** API base, e.g. `http://127.0.0.1:4000/api/v1`. Empty or invalid means "not configured". */
  readonly baseUrl: string;
  readonly getSupabaseClient: () => SupabaseClient | null;
  /** Test seam. Defaults to the global `fetch`, resolved at call time. */
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  readonly authTimeoutMs?: number;
}

type RefreshOutcome =
  | { readonly kind: 'token'; readonly token: string }
  | { readonly kind: 'rejected' }
  | { readonly kind: 'unavailable' };

interface RawResponse {
  readonly status: number;
  readonly text: string;
  readonly headerRequestId: string | null;
}

function parseBase(raw: string): URL | null {
  if (raw.trim() === '') return null;
  try {
    const url = new URL(raw);
    const schemeOk =
      url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname));
    if (!schemeOk || url.username !== '' || url.password !== '' || url.search || url.hash) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

/** A rejected-for-good session, as opposed to a transient/unreachable Auth service. */
function isTransientAuthFailure(error: unknown): boolean {
  if (isAuthRetryableFetchError(error)) return true;
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 500;
}

function raceTimeout<T>(promise: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(TIMED_OUT), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function createApiClient(deps: ApiClientDeps): ApiClient {
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const authTimeoutMs = deps.authTimeoutMs ?? AUTH_OPERATION_TIMEOUT_MS;
  const base = parseBase(deps.baseUrl);
  const basePath = base === null ? '' : base.pathname.replace(/\/+$/, '');

  let inflightRefresh: Promise<RefreshOutcome> | null = null;
  let inflightSignOut: Promise<void> | null = null;

  /**
   * Accepts only a RELATIVE API path (`/organizations`, `/profile/me?x=1`). It is appended to the
   * configured base and the result must stay on the same origin and under the base path, so a
   * caller can never aim the bearer token at another host.
   */
  function resolveUrl(path: string): URL {
    if (base === null) throw notConfiguredError();
    if (
      typeof path !== 'string' ||
      !path.startsWith('/') ||
      path.startsWith('//') ||
      // eslint-disable-next-line no-control-regex
      /[\\\u0000-\u001f\u007f#]/.test(path)
    ) {
      throw invalidRequestError();
    }
    let url: URL;
    try {
      url = new URL(`${basePath}${path}`, base.origin);
    } catch {
      throw invalidRequestError();
    }
    const underBase = url.pathname === basePath || url.pathname.startsWith(`${basePath}/`);
    if (url.origin !== base.origin || !underBase) throw invalidRequestError();
    return url;
  }

  function serialize(body: unknown): string | undefined {
    if (body === undefined) return undefined;
    try {
      const json = JSON.stringify(body);
      if (typeof json !== 'string') throw invalidRequestError();
      return json;
    } catch {
      throw invalidRequestError();
    }
  }

  /** Reads the CURRENT session token. Returns `undefined` when there is no session. */
  async function readAccessToken(): Promise<string | undefined> {
    const client = deps.getSupabaseClient();
    if (client === null) return undefined;
    let result;
    try {
      result = await raceTimeout(client.auth.getSession(), authTimeoutMs);
    } catch {
      throw authUnavailableError();
    }
    if (result === TIMED_OUT) throw authUnavailableError();
    if (result.error !== null) {
      if (isTransientAuthFailure(result.error)) throw authUnavailableError();
      return undefined;
    }
    return result.data.session?.access_token;
  }

  /** One HTTP attempt with its own timeout. Throws network/timeout ApiErrors only. */
  async function attempt(
    url: URL,
    method: Method,
    token: string | undefined,
    json: string | undefined,
  ): Promise<RawResponse> {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token !== undefined) headers.Authorization = `Bearer ${token}`;
    if (json !== undefined) headers['Content-Type'] = 'application/json';

    try {
      const doFetch = deps.fetch ?? ((input, init) => fetch(input, init));
      const response = await doFetch(url.toString(), {
        method,
        headers,
        ...(json === undefined ? {} : { body: json }),
        credentials: 'omit',
        cache: 'no-store',
        // A redirect would re-send the request elsewhere; the API never redirects.
        redirect: 'error',
        signal: controller.signal,
      });
      const text = await response.text();
      return {
        status: response.status,
        text,
        headerRequestId: response.headers.get('x-request-id'),
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw timedOut ? timeoutError() : networkError();
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Obtains a usable token after a 401, sharing ONE in-flight refresh between all callers.
   * `rejectedToken` is the token the backend just refused.
   */
  function refreshAfter401(rejectedToken: string): Promise<RefreshOutcome> {
    if (inflightRefresh !== null) return inflightRefresh;

    const flight = (async (): Promise<RefreshOutcome> => {
      const client = deps.getSupabaseClient();
      if (client === null) return { kind: 'unavailable' };
      try {
        // If the session already holds a DIFFERENT token (another request, or supabase-js's own
        // auto-refresh, got there first) use it instead of refreshing again.
        const current = await raceTimeout(client.auth.getSession(), authTimeoutMs);
        if (current === TIMED_OUT) return { kind: 'unavailable' };
        if (current.error !== null) {
          return isTransientAuthFailure(current.error)
            ? { kind: 'unavailable' }
            : { kind: 'rejected' };
        }
        const currentToken = current.data.session?.access_token;
        if (currentToken === undefined) return { kind: 'rejected' };
        if (currentToken !== rejectedToken) return { kind: 'token', token: currentToken };

        const refreshed = await raceTimeout(client.auth.refreshSession(), authTimeoutMs);
        if (refreshed === TIMED_OUT) return { kind: 'unavailable' };
        if (refreshed.error !== null) {
          return isTransientAuthFailure(refreshed.error)
            ? { kind: 'unavailable' }
            : { kind: 'rejected' };
        }
        const token = refreshed.data.session?.access_token;
        return token === undefined ? { kind: 'rejected' } : { kind: 'token', token };
      } catch {
        // A thrown error (offline, CORS, storage) is an outage, not proof the session is dead.
        return { kind: 'unavailable' };
      }
    })().finally(() => {
      inflightRefresh = null;
    });

    inflightRefresh = flight;
    return flight;
  }

  /** Ends the LOCAL session only. Shared between concurrent callers; never throws. */
  function signOutLocal(): Promise<void> {
    if (inflightSignOut !== null) return inflightSignOut;
    const flight = (async (): Promise<void> => {
      try {
        const client = deps.getSupabaseClient();
        if (client !== null) await raceTimeout(client.auth.signOut({ scope: 'local' }), authTimeoutMs);
      } catch {
        // Best effort: the caller is already failing with an unauthenticated error.
      }
    })().finally(() => {
      inflightSignOut = null;
    });
    inflightSignOut = flight;
    return flight;
  }

  function interpret<T>(response: RawResponse): T {
    if (response.status < 200 || response.status > 299) {
      throw apiErrorFromResponse(
        response.status,
        response.text.slice(0, MAX_ERROR_BODY_CHARS),
        response.headerRequestId,
      );
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(response.text);
    } catch {
      throw invalidResponseError();
    }
    const envelope = asRecord(parsed);
    if (envelope === undefined || !('data' in envelope)) throw invalidResponseError();
    // The caller's `T` is a compile-time contract only; services validate shapes they depend on.
    return envelope.data as T;
  }

  async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
    const url = resolveUrl(path);
    const json = serialize(body);

    const token = await readAccessToken();
    let response = await attempt(url, method, token, json);

    if (response.status === 401) {
      // Nothing to refresh without a session: the caller simply is not signed in.
      if (token === undefined) {
        throw unauthenticatedError(
          apiErrorFromResponse(401, response.text, response.headerRequestId).requestId,
        );
      }

      const outcome = await refreshAfter401(token);
      if (outcome.kind === 'unavailable') throw authUnavailableError();
      if (outcome.kind === 'rejected') {
        await signOutLocal();
        throw unauthenticatedError();
      }

      response = await attempt(url, method, outcome.token, json);
      if (response.status === 401) {
        await signOutLocal();
        throw unauthenticatedError(
          apiErrorFromResponse(401, response.text, response.headerRequestId).requestId,
        );
      }
    }

    return interpret<T>(response);
  }

  return {
    get: <T>(path: string) => request<T>('GET', path),
    post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
    patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
    put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  };
}

/** The application's shared client, bound to the build-time API base URL and the one Supabase client. */
const defaultClient = createApiClient({ baseUrl: __API_BASE_URL__, getSupabaseClient });

export const apiGet = <T>(path: string): Promise<T> => defaultClient.get<T>(path);
export const apiPost = <T>(path: string, body?: unknown): Promise<T> =>
  defaultClient.post<T>(path, body);
export const apiPatch = <T>(path: string, body?: unknown): Promise<T> =>
  defaultClient.patch<T>(path, body);
export const apiPut = <T>(path: string, body?: unknown): Promise<T> =>
  defaultClient.put<T>(path, body);
