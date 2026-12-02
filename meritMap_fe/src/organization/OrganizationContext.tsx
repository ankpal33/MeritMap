import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { ApiError, isApiError, type ApiFieldError } from '../services/api/apiErrors';
import {
  createOrganization as createOrganizationRequest,
  listMyOrganizations,
  slugFromName,
  validateOrganizationName,
  type Organization,
} from '../services/api/organizationService';

/** `idle`: nobody is signed in. */
export type OrganizationsStatus = 'idle' | 'loading' | 'ready' | 'error';

/** A UI-safe failure. `message` is always a fixed string, never raw server text. */
export interface OrganizationFailure {
  readonly message: string;
  readonly fieldErrors: readonly ApiFieldError[];
}

export type CreateOrganizationResult =
  | { readonly ok: true; readonly organization: Organization }
  | { readonly ok: false; readonly error: OrganizationFailure };

export interface OrganizationContextValue {
  /** The signed-in user's organizations (backend order, by name). Empty while loading/signed out. */
  readonly organizations: readonly Organization[];
  /**
   * The selected organization, or `null` when there are none. Deterministic: the user's explicit
   * choice while it is still in the list, otherwise the FIRST organization returned.
   */
  readonly selectedOrganization: Organization | null;
  readonly status: OrganizationsStatus;
  readonly error: OrganizationFailure | null;
  /** `true` while a creation request is in flight. */
  readonly creating: boolean;
  /** Re-fetch the list. A no-op while a request is already in flight. */
  reload(): void;
  /** Select one of the loaded organizations. Unknown ids are ignored. */
  selectOrganization(organizationId: string): void;
  /**
   * Create an organization from a name (the slug is derived). Local state changes ONLY after the
   * API confirms; on success the new organization is added and selected. Resolves immediately with
   * a failure if a creation is already in flight, so a double submit cannot create two.
   */
  createOrganization(name: string): Promise<CreateOrganizationResult>;
}

export const OrganizationContext = createContext<OrganizationContextValue | undefined>(undefined);

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
const ACCOUNT_CHANGED_MESSAGE = 'The signed-in account changed. Please try again.';
const BUSY_MESSAGE = 'Please wait for the current request to finish.';
const SLUG_TAKEN_MESSAGE = 'Could not create the workspace right now. Please try again.';

/** Attempt 0 uses the plain slug; a 409 (slug taken) retries with a random suffix. */
const MAX_CREATE_ATTEMPTS = 3;
const SUFFIX_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

const failure = (message: string): OrganizationFailure => ({ message, fieldErrors: [] });

function toFailure(error: unknown): OrganizationFailure {
  // ApiError messages are fixed per status/code (see apiErrors.ts); anything else is generic.
  return isApiError(error)
    ? { message: error.message, fieldErrors: error.fieldErrors }
    : failure(GENERIC_MESSAGE);
}

/** Uniqueness only, not a secret, so a non-crypto fallback is acceptable. */
function randomSuffix(): string {
  const bytes = new Uint8Array(4);
  const cryptoApi = (globalThis as { crypto?: Crypto }).crypto;
  if (cryptoApi !== undefined) cryptoApi.getRandomValues(bytes);
  else bytes.forEach((_, i) => (bytes[i] = Math.floor(Math.random() * 256)));
  return Array.from(bytes, (byte) => SUFFIX_ALPHABET[byte % SUFFIX_ALPHABET.length]).join('');
}

const byName = (a: Organization, b: Organization): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

/** State always carries the account it belongs to, so it can never be shown for another one. */
interface OrganizationsState {
  readonly userId: string;
  readonly status: 'loading' | 'ready' | 'error';
  readonly organizations: readonly Organization[];
  readonly error: OrganizationFailure | null;
}

interface Selection {
  readonly userId: string;
  readonly organizationId: string;
}

/**
 * Holds the signed-in user's organizations and the selected one. Mount it INSIDE `<AuthProvider>`.
 *
 * - Loads once per authenticated user id (token refreshes keep the id, so they do not refetch).
 *   Nothing is persisted: no localStorage, sessionStorage or cookies, and no stored preference.
 * - Sign-out or an account switch hides the previous account's data in the same render (state is
 *   matched against the current user id), then discards it. Responses for a previous account are
 *   ignored.
 * - A failed request never touches the session; it only sets an error state with a retry.
 * - One in-flight list request per user id is shared, so StrictMode's double effect issues one GET.
 * - Reload and create are mutually exclusive, so a stale list can never overwrite a new creation.
 */
export const OrganizationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [state, setState] = useState<OrganizationsState | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [creatingFor, setCreatingFor] = useState<string | null>(null);

  const activeUserId = useRef<string | null>(null);
  const inflight = useRef<{ userId: string; promise: Promise<void> } | null>(null);
  const creatingRef = useRef(false);

  const load = useCallback((forUserId: string): void => {
    if (inflight.current?.userId === forUserId || creatingRef.current) return;

    setState((previous) =>
      previous !== null && previous.userId === forUserId
        ? { ...previous, status: 'loading', error: null }
        : { userId: forUserId, status: 'loading', organizations: [], error: null },
    );

    const promise: Promise<void> = listMyOrganizations()
      .then(
        (organizations) => {
          if (activeUserId.current !== forUserId) return; // account changed meanwhile: discard
          setState({ userId: forUserId, status: 'ready', organizations, error: null });
        },
        (error: unknown) => {
          if (activeUserId.current !== forUserId) return;
          setState((previous) => ({
            userId: forUserId,
            status: 'error',
            // Keep what is already known for THIS account so a failed refresh does not blank it.
            organizations:
              previous !== null && previous.userId === forUserId ? previous.organizations : [],
            error: toFailure(error),
          }));
        },
      )
      .then(() => {
        if (inflight.current?.promise === promise) inflight.current = null;
      });

    inflight.current = { userId: forUserId, promise };
  }, []);

  useEffect(() => {
    if (userId === null) {
      activeUserId.current = null;
      inflight.current = null;
      creatingRef.current = false;
      setState(null);
      setSelection(null);
      setCreatingFor(null);
      return;
    }
    activeUserId.current = userId;
    load(userId);
    return () => {
      // Also runs for StrictMode's simulated unmount; the immediate re-run re-activates the user
      // and `load` joins the request already in flight.
      activeUserId.current = null;
    };
  }, [userId, load]);

  const reload = useCallback((): void => {
    const current = activeUserId.current;
    if (current !== null) load(current);
  }, [load]);

  const selectOrganization = useCallback(
    (organizationId: string): void => {
      const current = activeUserId.current;
      if (current === null) return;
      setSelection({ userId: current, organizationId });
    },
    [],
  );

  const createOrganization = useCallback(
    async (rawName: string): Promise<CreateOrganizationResult> => {
      const forUserId = activeUserId.current;
      if (forUserId === null) return { ok: false, error: failure(ACCOUNT_CHANGED_MESSAGE) };
      if (creatingRef.current || inflight.current?.userId === forUserId) {
        return { ok: false, error: failure(BUSY_MESSAGE) };
      }

      const checked = validateOrganizationName(rawName);
      if (!checked.ok) return { ok: false, error: failure(checked.message) };

      creatingRef.current = true;
      setCreatingFor(forUserId);
      try {
        let conflict = false;
        for (let attempt = 0; attempt < MAX_CREATE_ATTEMPTS; attempt += 1) {
          try {
            const organization = await createOrganizationRequest({
              name: checked.name,
              slug: slugFromName(checked.name, attempt === 0 ? undefined : randomSuffix()),
            });
            if (activeUserId.current !== forUserId) {
              return { ok: false, error: failure(ACCOUNT_CHANGED_MESSAGE) };
            }
            setState((previous) => {
              const existing =
                previous !== null && previous.userId === forUserId ? previous : null;
              const others = (existing?.organizations ?? []).filter(
                (item) => item.id !== organization.id,
              );
              return {
                userId: forUserId,
                // A failed earlier list stays "error" so the retry affordance remains.
                status: existing?.status === 'error' ? 'error' : 'ready',
                organizations: [...others, organization].sort(byName),
                error: existing?.error ?? null,
              };
            });
            setSelection({ userId: forUserId, organizationId: organization.id });
            return { ok: true, organization };
          } catch (error) {
            // 409 means the slug is taken and NOTHING was created, so retrying cannot duplicate.
            if (error instanceof ApiError && error.status === 409) {
              conflict = true;
              continue;
            }
            return { ok: false, error: toFailure(error) };
          }
        }
        return { ok: false, error: failure(conflict ? SLUG_TAKEN_MESSAGE : GENERIC_MESSAGE) };
      } finally {
        creatingRef.current = false;
        setCreatingFor((current) => (current === forUserId ? null : current));
      }
    },
    [],
  );

  const value = useMemo<OrganizationContextValue>(() => {
    // State from a different account is invisible, even for the render before the effect resets it.
    const own = userId !== null && state !== null && state.userId === userId ? state : null;
    const organizations = own?.organizations ?? [];
    const status: OrganizationsStatus =
      userId === null ? 'idle' : own === null ? 'loading' : own.status;

    const chosenId =
      selection !== null && selection.userId === userId ? selection.organizationId : null;
    const selectedOrganization =
      organizations.find((organization) => organization.id === chosenId) ??
      organizations[0] ??
      null;

    return {
      organizations,
      selectedOrganization,
      status,
      error: own?.error ?? null,
      creating: userId !== null && creatingFor === userId,
      reload,
      selectOrganization: (organizationId: string) => {
        if (organizations.some((organization) => organization.id === organizationId)) {
          selectOrganization(organizationId);
        }
      },
      createOrganization,
    };
  }, [state, selection, creatingFor, userId, reload, selectOrganization, createOrganization]);

  return <OrganizationContext.Provider value={value}>{children}</OrganizationContext.Provider>;
};
