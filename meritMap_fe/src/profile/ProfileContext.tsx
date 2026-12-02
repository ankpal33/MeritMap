import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { isApiError, type ApiFieldError } from '../services/api/apiErrors';
import {
  fetchMyProfile,
  updateMyProfile,
  type Profile,
  type ProfilePatch,
} from '../services/api/profileService';

/** `idle`: nobody is signed in. */
export type ProfileStatus = 'idle' | 'loading' | 'ready' | 'error';

/** A UI-safe failure. `message` is always a fixed string, never raw server text. */
export interface ProfileFailure {
  readonly message: string;
  /** Field-level validation messages from a rejected update (400 only). */
  readonly fieldErrors: readonly ApiFieldError[];
}

export type UpdateProfileResult =
  | { readonly ok: true; readonly profile: Profile }
  | { readonly ok: false; readonly error: ProfileFailure };

export interface ProfileContextValue {
  /** The signed-in user's profile, or `null` while loading / on failure / when signed out. */
  readonly profile: Profile | null;
  readonly status: ProfileStatus;
  readonly error: ProfileFailure | null;
  /** Retry after a failure. A no-op while a request is already in flight. */
  reload(): void;
  /**
   * PATCH the caller's own profile. Local state changes ONLY after the API confirms the save, and
   * only if the same account is still signed in.
   */
  updateProfile(patch: ProfilePatch): Promise<UpdateProfileResult>;
}

export const ProfileContext = createContext<ProfileContextValue | undefined>(undefined);

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';
const ACCOUNT_CHANGED_MESSAGE = 'The signed-in account changed. Please try again.';

const failure = (message: string): ProfileFailure => ({ message, fieldErrors: [] });

function toFailure(error: unknown): ProfileFailure {
  // ApiError messages are fixed per status/code (see apiErrors.ts); anything else is generic.
  return isApiError(error)
    ? { message: error.message, fieldErrors: error.fieldErrors }
    : failure(GENERIC_MESSAGE);
}

/** State always carries the account it belongs to, so it can never be shown for another one. */
interface ProfileState {
  readonly userId: string;
  readonly status: 'loading' | 'ready' | 'error';
  readonly profile: Profile | null;
  readonly error: ProfileFailure | null;
}

/**
 * Holds the current user's profile. Mount it INSIDE `<AuthProvider>`.
 *
 * - Loads once per authenticated user id (token refreshes do not change the id, so they do not
 *   refetch). Nothing is persisted: no localStorage, sessionStorage or cookies.
 * - Sign-out or an account switch hides the previous profile in the same render (state is
 *   matched against the current user id), then discards it.
 * - A failed request never touches the session; it only sets an error state with a retry.
 * - An in-flight request per user id is shared, so React StrictMode's double effect in
 *   development issues a single GET.
 */
export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [state, setState] = useState<ProfileState | null>(null);

  /** The account whose results may currently be applied. `null` while signed out / unmounted. */
  const activeUserId = useRef<string | null>(null);
  const inflight = useRef<{ userId: string; promise: Promise<void> } | null>(null);

  const load = useCallback((forUserId: string): void => {
    if (inflight.current?.userId === forUserId) return;

    setState((previous) =>
      previous !== null && previous.userId === forUserId
        ? { ...previous, status: 'loading', error: null }
        : { userId: forUserId, status: 'loading', profile: null, error: null },
    );

    const promise: Promise<void> = fetchMyProfile()
      .then(
        (profile) => {
          if (activeUserId.current !== forUserId) return; // account changed meanwhile: discard
          if (profile.id !== forUserId) {
            // Never display a profile that is not the signed-in user's.
            setState({
              userId: forUserId,
              status: 'error',
              profile: null,
              error: failure(GENERIC_MESSAGE),
            });
            return;
          }
          setState({ userId: forUserId, status: 'ready', profile, error: null });
        },
        (error: unknown) => {
          if (activeUserId.current !== forUserId) return;
          setState((previous) => ({
            userId: forUserId,
            status: 'error',
            profile: previous !== null && previous.userId === forUserId ? previous.profile : null,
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
      setState(null);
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

  const updateProfile = useCallback(async (patch: ProfilePatch): Promise<UpdateProfileResult> => {
    const forUserId = activeUserId.current;
    if (forUserId === null) return { ok: false, error: failure(ACCOUNT_CHANGED_MESSAGE) };
    try {
      const profile = await updateMyProfile(patch);
      if (activeUserId.current !== forUserId || profile.id !== forUserId) {
        return { ok: false, error: failure(ACCOUNT_CHANGED_MESSAGE) };
      }
      setState({ userId: forUserId, status: 'ready', profile, error: null });
      return { ok: true, profile };
    } catch (error) {
      // A failed save leaves the displayed profile exactly as it was.
      return { ok: false, error: toFailure(error) };
    }
  }, []);

  const value = useMemo<ProfileContextValue>(() => {
    // State from a different account is invisible, even for the render before the effect resets it.
    const own = userId !== null && state !== null && state.userId === userId ? state : null;
    const status: ProfileStatus = userId === null ? 'idle' : own === null ? 'loading' : own.status;
    return {
      profile: own?.profile ?? null,
      status,
      error: own?.error ?? null,
      reload,
      updateProfile,
    };
  }, [state, userId, reload, updateProfile]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
};
