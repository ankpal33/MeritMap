import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isAuthError, isAuthRetryableFetchError, type Session, type User } from '@supabase/supabase-js';
import { getSupabaseClient } from '../services/supabase/supabaseClient';

/**
 * Authentication state for the whole application, backed by Supabase Auth.
 *
 * Security notes
 * - Nothing in this file logs. Passwords, access tokens and refresh tokens are never written to
 *   the console, to storage (other than supabase-js's own session persistence) or to state beyond
 *   the `Session` object that supabase-js itself returns.
 * - Errors returned to callers carry a stable `code` and a FIXED message. Raw server messages are
 *   not forwarded, so they cannot leak internals or help account enumeration.
 */

export type AuthFailureCode =
  | 'not_configured'
  | 'invalid_input'
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'user_already_exists'
  | 'weak_password'
  | 'signup_disabled'
  | 'rate_limited'
  | 'network'
  | 'unknown';

export interface AuthFailure {
  readonly code: AuthFailureCode;
  readonly message: string;
}

export type SignInResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: AuthFailure };

/**
 * - `signed_in`: a session exists (email confirmation is disabled on the project).
 * - `confirmation_required`: the account was accepted but there is NO session yet; the user must
 *   confirm their email first. This is deliberately NOT a signed-in state.
 */
export type SignUpResult =
  | { readonly ok: true; readonly status: 'signed_in' | 'confirmation_required' }
  | { readonly ok: false; readonly error: AuthFailure };

export type SignOutResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: AuthFailure };

export interface AuthContextValue {
  /** The current session, or `null` when signed out (or while `loading`). */
  readonly session: Session | null;
  /** Convenience: `session?.user ?? null`. */
  readonly user: User | null;
  /**
   * `true` ONLY until the initial session restoration has finished, once per page load. It does
   * not toggle during sign-in, sign-up, sign-out or token refresh. Never `true` when Supabase is
   * not configured.
   */
  readonly loading: boolean;
  /** `false` when the Supabase environment variables are missing or invalid. */
  readonly configured: boolean;
  signIn(email: string, password: string): Promise<SignInResult>;
  signUp(email: string, password: string): Promise<SignUpResult>;
  signOut(): Promise<SignOutResult>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const MESSAGES: Readonly<Record<AuthFailureCode, string>> = {
  not_configured: 'Authentication is not configured for this environment.',
  invalid_input: 'Enter an email address and a password.',
  invalid_credentials: 'The email or password is incorrect.',
  email_not_confirmed: 'Confirm your email address before signing in.',
  user_already_exists: 'An account with this email already exists.',
  weak_password: 'Choose a stronger password.',
  signup_disabled: 'Sign-up is currently disabled.',
  rate_limited: 'Too many attempts. Please wait a moment and try again.',
  network: 'Could not reach the authentication service. Check your connection and try again.',
  unknown: 'Something went wrong. Please try again.',
};

const failure = (code: AuthFailureCode): AuthFailure => ({ code, message: MESSAGES[code] });

function toFailure(error: unknown): AuthFailure {
  if (isAuthRetryableFetchError(error)) return failure('network');
  if (isAuthError(error)) {
    switch (error.code) {
      case 'invalid_credentials':
        return failure('invalid_credentials');
      case 'email_not_confirmed':
        return failure('email_not_confirmed');
      case 'user_already_exists':
      case 'email_exists':
        return failure('user_already_exists');
      case 'weak_password':
        return failure('weak_password');
      case 'signup_disabled':
        return failure('signup_disabled');
      case 'over_request_rate_limit':
      case 'over_email_send_rate_limit':
        return failure('rate_limited');
      default:
        return error.status === 429 ? failure('rate_limited') : failure('unknown');
    }
  }
  // A thrown non-auth error from fetch (offline, DNS, CORS) surfaces as a TypeError.
  return error instanceof TypeError ? failure('network') : failure('unknown');
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Resolved once per provider; the client itself is a process-wide singleton.
  const client = useMemo(() => getSupabaseClient(), []);

  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(client !== null);

  /**
   * Set as soon as ANY authoritative auth update has been applied (an auth event, or the result
   * of an explicit sign-in/sign-up). The initial `getSession()` result is older than any of those,
   * so once this is true it must never overwrite state.
   */
  const authoritativeUpdateSeen = useRef(false);

  useEffect(() => {
    if (client === null) {
      // Not configured: signed-out, and never "loading" forever.
      setSession(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    // 1. Subscribe FIRST so no event emitted while `getSession()` is in flight can be missed.
    //    The callback only sets state: supabase-js awaits callbacks, so it must stay fast and
    //    must not call back into the auth client.
    const { data } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (cancelled) return;
      authoritativeUpdateSeen.current = true;
      setSession(nextSession);
      setLoading(false); // INITIAL_SESSION (or any later event) means restoration is complete.
    });

    // 2. Restore the persisted session explicitly. Normally INITIAL_SESSION arrives first and
    //    this is a no-op; it is the fallback if no event is delivered.
    client.auth.getSession().then(
      ({ data: restored }) => {
        if (cancelled || authoritativeUpdateSeen.current) return;
        setSession(restored.session);
        setLoading(false);
      },
      () => {
        // Restoration failed (storage unavailable, etc.): treat as signed out, never hang.
        if (cancelled || authoritativeUpdateSeen.current) return;
        setSession(null);
        setLoading(false);
      },
    );

    // 3. Clean up. Also covers React StrictMode's mount-unmount-mount in development.
    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, [client]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      if (client === null) return { ok: false, error: failure('not_configured') };
      const trimmedEmail = email.trim();
      if (trimmedEmail === '' || password === '') {
        return { ok: false, error: failure('invalid_input') };
      }
      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error !== null) return { ok: false, error: toFailure(error) };
        if (data.session === null) return { ok: false, error: failure('unknown') };
        authoritativeUpdateSeen.current = true;
        setSession(data.session);
        setLoading(false);
        return { ok: true };
      } catch (error) {
        return { ok: false, error: toFailure(error) };
      }
    },
    [client],
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<SignUpResult> => {
      if (client === null) return { ok: false, error: failure('not_configured') };
      const trimmedEmail = email.trim();
      if (trimmedEmail === '' || password === '') {
        return { ok: false, error: failure('invalid_input') };
      }
      try {
        const { data, error } = await client.auth.signUp({ email: trimmedEmail, password });
        if (error !== null) return { ok: false, error: toFailure(error) };

        // Email confirmation enabled: Supabase returns the user but NO session. That is a
        // successful sign-up but NOT a signed-in state, so no session state is touched here.
        // (For an already-registered address Supabase deliberately returns an obfuscated user
        // with no identities and no error; it is reported the same way, so sign-up cannot be
        // used to discover which emails have accounts.)
        if (data.session === null) {
          return data.user === null
            ? { ok: false, error: failure('unknown') }
            : { ok: true, status: 'confirmation_required' };
        }

        // Confirmation disabled: a session was issued immediately.
        authoritativeUpdateSeen.current = true;
        setSession(data.session);
        setLoading(false);
        return { ok: true, status: 'signed_in' };
      } catch (error) {
        return { ok: false, error: toFailure(error) };
      }
    },
    [client],
  );

  const signOut = useCallback(async (): Promise<SignOutResult> => {
    if (client === null) return { ok: false, error: failure('not_configured') };
    try {
      // 'local' ends THIS browser's session only; other devices stay signed in.
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error !== null) return { ok: false, error: toFailure(error) };
      // The SIGNED_OUT event also clears state; setting it here makes the result immediate.
      authoritativeUpdateSeen.current = true;
      setSession(null);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: toFailure(error) };
    }
  }, [client]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      configured: client !== null,
      signIn,
      signUp,
      signOut,
    }),
    [session, loading, client, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
