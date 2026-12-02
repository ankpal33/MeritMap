import { useAuth } from '../auth/useAuth';
import type { Profile } from '../services/api/profileService';
import type { ProfileStatus } from './ProfileContext';
import { useProfile } from './useProfile';

export interface CurrentIdentity {
  /** Always non-empty: full name, else email, else a generic label. */
  readonly displayName: string;
  readonly email: string | undefined;
  readonly avatarUrl: string | null;
  /** A short second line for the UI, or `undefined` when there is nothing useful to show. */
  readonly secondaryText: string | undefined;
  readonly status: ProfileStatus;
  /** Safe message when the profile failed to load. */
  readonly errorMessage: string | undefined;
  retry(): void;
}

const FALLBACK_NAME = 'Your account';

/**
 * Derives what to display for "me" from the profile, falling back to the Auth session email.
 * The Auth email belongs to the signed-in user by construction, so it is safe to show while the
 * profile is loading or unavailable. A profile for any other account is never visible here.
 */
export function deriveIdentity(
  profile: Profile | null,
  authEmail: string | undefined,
  status: ProfileStatus,
): Omit<CurrentIdentity, 'retry' | 'errorMessage'> {
  const email = profile?.email ?? authEmail;
  const fullName = profile?.fullName?.trim() || undefined;
  const displayName = fullName ?? email ?? FALLBACK_NAME;

  let secondaryText: string | undefined;
  if (profile !== null) {
    secondaryText = fullName !== undefined ? email : undefined;
  } else if (status === 'loading') {
    secondaryText = 'Loading profile…';
  } else if (status === 'error') {
    secondaryText = 'Profile unavailable';
  }

  return {
    displayName,
    email,
    avatarUrl: profile?.avatarUrl ?? null,
    secondaryText,
    status,
  };
}

/** The signed-in user's display identity (name, email, avatar) for the app shell. */
export function useCurrentIdentity(): CurrentIdentity {
  const { user } = useAuth();
  const { profile, status, error, reload } = useProfile();
  return {
    ...deriveIdentity(profile, user?.email ?? undefined, status),
    errorMessage: error?.message,
    retry: reload,
  };
}
