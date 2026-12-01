import { AppError } from '../../utils/AppError.js';
import type { AuthContext } from '../auth/auth.types.js';
import type { OrganizationRepository } from './organization.repository.js';
import type { OrganizationMember, OrganizationWithRole } from './organization.types.js';

export interface OrganizationService {
  list(auth: AuthContext): Promise<OrganizationWithRole[]>;
  create(auth: AuthContext, input: { name: string; slug: string }): Promise<OrganizationWithRole>;
  get(auth: AuthContext, organizationId: string): Promise<OrganizationWithRole>;
  listMembers(auth: AuthContext, organizationId: string): Promise<OrganizationMember[]>;
}

/**
 * Deliberately identical for "does not exist" and "exists but you are not a member": a client
 * must not be able to enumerate organizations by guessing UUIDs.
 */
const organizationNotFound = (): AppError =>
  new AppError({ status: 404, code: 'ORGANIZATION_NOT_FOUND', message: 'Organization not found.' });

export function createOrganizationService(repository: OrganizationRepository): OrganizationService {
  async function getWithRole(
    auth: AuthContext,
    organizationId: string,
  ): Promise<OrganizationWithRole> {
    const [organization, role] = await Promise.all([
      repository.findVisible(auth, organizationId),
      repository.findOwnRole(auth, organizationId),
    ]);
    if (organization === null || role === null) throw organizationNotFound();
    return { ...organization, role };
  }

  return {
    async list(auth) {
      const [organizations, roles] = await Promise.all([
        repository.listVisible(auth),
        repository.listOwnRoles(auth),
      ]);
      return organizations.flatMap((organization) => {
        const role = roles.get(organization.id);
        return role === undefined ? [] : [{ ...organization, role }];
      });
    },

    async create(auth, input) {
      const organization = await repository.create(auth, input);
      // The creator is the owner by construction (atomic function); no role lookup is needed.
      return { ...organization, role: 'owner' };
    },

    get: getWithRole,

    async listMembers(auth, organizationId) {
      // Membership is established first, so non-members get the same 404 as a missing org.
      await getWithRole(auth, organizationId);
      // Owner/admin receive the roster; any other member receives only their own row. That
      // scoping is enforced by the database policy, not by this code.
      return repository.listMembers(auth, organizationId);
    },
  };
}
