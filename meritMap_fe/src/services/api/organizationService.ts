import { apiGet, apiPost, type ApiClient } from './apiClient';
import { invalidRequestError, invalidResponseError } from './apiErrors';

/**
 * Organizations API (`/api/v1/organizations`).
 *
 * Mirrors the backend contract (`meritMap_be/src/modules/organizations`):
 * - GET  /organizations      -> { data: OrganizationWithRole[] } (ordered by name, max 200)
 * - POST /organizations      -> 201 { data: OrganizationWithRole } (role is always 'owner'),
 *   body `{ name, slug }` (strict, no other keys). `name`: trimmed, 2-100 chars, no control
 *   characters. `slug`: 3-50 chars, `^[a-z0-9]+(-[a-z0-9]+)*$`, globally unique (409 when taken).
 * - GET  /organizations/:id  -> { data: OrganizationWithRole } (404 for missing AND non-member)
 *
 * Authentication and token handling live entirely in the API client. Responses are validated
 * before use because the API client's `T` is a compile-time contract only.
 */

export const ORGANIZATION_ROLES = ['owner', 'admin', 'recruiter', 'interviewer', 'viewer'] as const;
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

/** An organization plus the CALLER's role in it. */
export interface Organization {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly role: OrganizationRole;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateOrganizationInput {
  readonly name: string;
  readonly slug: string;
}

export interface OrganizationService {
  listMyOrganizations(): Promise<Organization[]>;
  createOrganization(input: CreateOrganizationInput): Promise<Organization>;
  getOrganization(organizationId: string): Promise<Organization>;
}

// -- Validation shared with the backend rules ---------------------------------------------------

export const ORGANIZATION_NAME_MIN = 2;
export const ORGANIZATION_NAME_MAX = 100;
export const ORGANIZATION_SLUG_MIN = 3;
export const ORGANIZATION_SLUG_MAX = 50;

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/;

/** Returns the normalized (trimmed) name, or a UI-safe message when it breaks the backend rules. */
export function validateOrganizationName(
  raw: string,
): { readonly ok: true; readonly name: string } | { readonly ok: false; readonly message: string } {
  const name = raw.trim();
  if (name === '') return { ok: false, message: 'Enter a workspace name.' };
  if (name.length < ORGANIZATION_NAME_MIN) {
    return { ok: false, message: `Use at least ${ORGANIZATION_NAME_MIN} characters.` };
  }
  if (name.length > ORGANIZATION_NAME_MAX) {
    return { ok: false, message: `Use at most ${ORGANIZATION_NAME_MAX} characters.` };
  }
  if (CONTROL_CHARS.test(name)) {
    return { ok: false, message: 'The name contains characters that are not allowed.' };
  }
  return { ok: true, name };
}

/**
 * Derives a backend-valid slug from a name (lowercase ASCII letters, digits, single hyphens).
 * `suffix`, when given, is appended so a taken slug can be retried. Falls back to "workspace" when
 * the name has no ASCII letters or digits. The result always satisfies the backend slug rules.
 */
export function slugFromName(name: string, suffix?: string): string {
  const cleanSuffix = (suffix ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const reserved = cleanSuffix === '' ? 0 : cleanSuffix.length + 1;

  let base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, ORGANIZATION_SLUG_MAX - reserved)
    .replace(/-+$/g, '');

  if (base === '') base = 'workspace';
  let slug = cleanSuffix === '' ? base : `${base}-${cleanSuffix}`;
  while (slug.length < ORGANIZATION_SLUG_MIN) slug += '0';
  return SLUG_PATTERN.test(slug) && slug.length <= ORGANIZATION_SLUG_MAX ? slug : 'workspace';
}

// -- Response parsing ---------------------------------------------------------------------------

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value !== '';

const isRole = (value: unknown): value is OrganizationRole =>
  typeof value === 'string' && (ORGANIZATION_ROLES as readonly string[]).includes(value);

function parseOrganization(value: unknown): Organization {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalidResponseError();
  }
  const { id, name, slug, role, createdAt, updatedAt } = value as Record<string, unknown>;
  if (
    !isNonEmptyString(id) ||
    !UUID_PATTERN.test(id) ||
    !isNonEmptyString(name) ||
    !isNonEmptyString(slug) ||
    !isRole(role) ||
    !isNonEmptyString(createdAt) ||
    !isNonEmptyString(updatedAt)
  ) {
    throw invalidResponseError();
  }
  return { id, name, slug, role, createdAt, updatedAt };
}

function parseOrganizationList(value: unknown): Organization[] {
  if (!Array.isArray(value)) throw invalidResponseError();
  const parsed = value.map(parseOrganization);
  // A duplicated id would make selection ambiguous: treat it as a malformed response.
  if (new Set(parsed.map((organization) => organization.id)).size !== parsed.length) {
    throw invalidResponseError();
  }
  return parsed;
}

export function createOrganizationService(
  client: Pick<ApiClient, 'get' | 'post'>,
): OrganizationService {
  return {
    async listMyOrganizations() {
      return parseOrganizationList(await client.get<unknown>('/organizations'));
    },

    async createOrganization(input) {
      const checked = validateOrganizationName(input.name);
      if (!checked.ok || !SLUG_PATTERN.test(input.slug) || input.slug.length < ORGANIZATION_SLUG_MIN || input.slug.length > ORGANIZATION_SLUG_MAX) {
        throw invalidRequestError();
      }
      // Exactly the two keys the strict backend schema accepts.
      return parseOrganization(
        await client.post<unknown>('/organizations', { name: checked.name, slug: input.slug }),
      );
    },

    async getOrganization(organizationId) {
      if (!UUID_PATTERN.test(organizationId)) throw invalidRequestError();
      return parseOrganization(
        await client.get<unknown>(`/organizations/${encodeURIComponent(organizationId)}`),
      );
    },
  };
}

const defaultService = createOrganizationService({ get: apiGet, post: apiPost });

export const listMyOrganizations = (): Promise<Organization[]> =>
  defaultService.listMyOrganizations();
export const createOrganization = (input: CreateOrganizationInput): Promise<Organization> =>
  defaultService.createOrganization(input);
export const getOrganization = (organizationId: string): Promise<Organization> =>
  defaultService.getOrganization(organizationId);
