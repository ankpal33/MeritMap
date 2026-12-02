import { apiGet, apiPatch, type ApiClient } from './apiClient';
import { invalidRequestError, invalidResponseError } from './apiErrors';

/**
 * Profile API (`/api/v1/profile/me`).
 *
 * The shapes below mirror the backend contract (`meritMap_be/src/modules/profiles`):
 * - GET   /profile/me -> { data: Profile }
 * - PATCH /profile/me -> { data: Profile }, body `{ fullName?, avatarUrl? }` (strict: no other
 *   keys; at least one required; `fullName` 1-200 chars or null; `avatarUrl` an https URL or null).
 *
 * Authentication and token handling live entirely in the API client; nothing here sees a token.
 * Responses are validated before use because the API client's `T` is a compile-time contract only.
 */

export interface Profile {
  readonly id: string;
  /** Comes from the verified token on the backend, so it may be absent. */
  readonly email: string | undefined;
  readonly fullName: string | null;
  readonly avatarUrl: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** The only fields a user may change on their own profile. `null` clears a value. */
export interface ProfilePatch {
  readonly fullName?: string | null;
  readonly avatarUrl?: string | null;
}

export interface ProfileService {
  fetchMyProfile(): Promise<Profile>;
  updateMyProfile(patch: ProfilePatch): Promise<Profile>;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

const isStringOrNull = (value: unknown): value is string | null =>
  value === null || typeof value === 'string';

function parseProfile(value: unknown): Profile {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalidResponseError();
  }
  const raw = value as Record<string, unknown>;
  const { id, email, fullName, avatarUrl, createdAt, updatedAt } = raw;

  if (
    !isNonEmptyString(id) ||
    !isStringOrNull(fullName) ||
    !isStringOrNull(avatarUrl) ||
    !isNonEmptyString(createdAt) ||
    !isNonEmptyString(updatedAt) ||
    (email !== undefined && email !== null && typeof email !== 'string')
  ) {
    throw invalidResponseError();
  }

  return {
    id,
    email: typeof email === 'string' && email !== '' ? email : undefined,
    fullName,
    avatarUrl,
    createdAt,
    updatedAt,
  };
}

export function createProfileService(client: Pick<ApiClient, 'get' | 'patch'>): ProfileService {
  return {
    async fetchMyProfile() {
      return parseProfile(await client.get<unknown>('/profile/me'));
    },

    async updateMyProfile(patch) {
      // Send only the keys the caller actually set; the backend rejects an empty body.
      const body: { fullName?: string | null; avatarUrl?: string | null } = {};
      if (patch.fullName !== undefined) body.fullName = patch.fullName;
      if (patch.avatarUrl !== undefined) body.avatarUrl = patch.avatarUrl;
      if (Object.keys(body).length === 0) throw invalidRequestError();

      return parseProfile(await client.patch<unknown>('/profile/me', body));
    },
  };
}

const defaultService = createProfileService({ get: apiGet, patch: apiPatch });

export const fetchMyProfile = (): Promise<Profile> => defaultService.fetchMyProfile();
export const updateMyProfile = (patch: ProfilePatch): Promise<Profile> =>
  defaultService.updateMyProfile(patch);
