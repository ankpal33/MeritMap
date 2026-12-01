import { z } from 'zod';
import type { UserClientFactory } from '../../services/supabase/userClient.js';
import { mapDbError } from '../../services/supabase/dbErrors.js';
import { parseRows } from '../../services/supabase/rows.js';
import type { AuthContext } from '../auth/auth.types.js';
import {
  MEMBERSHIP_STATUSES,
  ORGANIZATION_ROLES,
  type Organization,
  type OrganizationMember,
  type OrganizationRole,
} from './organization.types.js';

/**
 * Persistence port. Every method acts as the verified caller, so the database (RLS) decides what
 * is visible. No method accepts a user id; the caller's identity is `auth`.
 */
export interface OrganizationRepository {
  /** Organizations visible to the caller (active memberships only, enforced by RLS). */
  listVisible(auth: AuthContext): Promise<Organization[]>;
  /** The caller's ACTIVE role in each organization (own memberships only). */
  listOwnRoles(auth: AuthContext): Promise<Map<string, OrganizationRole>>;
  findVisible(auth: AuthContext, organizationId: string): Promise<Organization | null>;
  findOwnRole(auth: AuthContext, organizationId: string): Promise<OrganizationRole | null>;
  /** Atomic: creates the organization and the caller's owner membership in one transaction. */
  create(auth: AuthContext, input: { name: string; slug: string }): Promise<Organization>;
  /** Memberships the caller may see (whole roster for owner/admin, own row otherwise; by RLS). */
  listMembers(auth: AuthContext, organizationId: string): Promise<OrganizationMember[]>;
}

const organizationRow = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});
const memberRow = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  role: z.enum(ORGANIZATION_ROLES),
  status: z.enum(MEMBERSHIP_STATUSES),
  created_at: z.string(),
});
const ownRoleRow = z.object({ organization_id: z.uuid(), role: z.enum(ORGANIZATION_ROLES) });

const ORG_COLUMNS = 'id, name, slug, created_at, updated_at';

const toOrganization = (row: z.output<typeof organizationRow>): Organization => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function createSupabaseOrganizationRepository(
  userClients: UserClientFactory,
): OrganizationRepository {
  return {
    async listVisible(auth) {
      const { data, error } = await userClients(auth.accessToken)
        .from('organizations')
        .select(ORG_COLUMNS)
        .order('name', { ascending: true })
        .limit(200);
      if (error) throw mapDbError(error, 'organizations.list');
      return parseRows(z.array(organizationRow), data, 'organizations.list').map(toOrganization);
    },

    async listOwnRoles(auth) {
      const { data, error } = await userClients(auth.accessToken)
        .from('organization_members')
        .select('organization_id, role')
        .eq('user_id', auth.userId)
        .eq('status', 'active')
        .limit(200);
      if (error) throw mapDbError(error, 'organization_members.ownRoles');
      const rows = parseRows(z.array(ownRoleRow), data, 'organization_members.ownRoles');
      return new Map(rows.map((row) => [row.organization_id, row.role]));
    },

    async findVisible(auth, organizationId) {
      const { data, error } = await userClients(auth.accessToken)
        .from('organizations')
        .select(ORG_COLUMNS)
        .eq('id', organizationId)
        .maybeSingle();
      if (error) throw mapDbError(error, 'organizations.find');
      return data === null
        ? null
        : toOrganization(parseRows(organizationRow, data, 'organizations.find'));
    },

    async findOwnRole(auth, organizationId) {
      const { data, error } = await userClients(auth.accessToken)
        .from('organization_members')
        .select('organization_id, role')
        .eq('organization_id', organizationId)
        .eq('user_id', auth.userId)
        .eq('status', 'active')
        .maybeSingle();
      if (error) throw mapDbError(error, 'organization_members.ownRole');
      return data === null
        ? null
        : parseRows(ownRoleRow, data, 'organization_members.ownRole').role;
    },

    async create(auth, input) {
      // One RPC = one transaction. The function derives the owner from auth.uid(); this call
      // sends no user id, so none could be forged.
      const response = await userClients(auth.accessToken).rpc('create_organization', {
        p_name: input.name,
        p_slug: input.slug,
      });
      if (response.error) throw mapDbError(response.error, 'create_organization');
      const data: unknown = response.data;
      return toOrganization(parseRows(organizationRow, data, 'create_organization'));
    },

    async listMembers(auth, organizationId) {
      const { data, error } = await userClients(auth.accessToken)
        .from('organization_members')
        .select('id, user_id, role, status, created_at')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: true })
        .limit(500);
      if (error) throw mapDbError(error, 'organization_members.list');
      return parseRows(z.array(memberRow), data, 'organization_members.list').map((row) => ({
        id: row.id,
        userId: row.user_id,
        role: row.role,
        status: row.status,
        createdAt: row.created_at,
      }));
    },
  };
}
