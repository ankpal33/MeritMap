import { AppError } from '../../utils/AppError.js';
import type { AuthContext } from '../auth/auth.types.js';
import type { OrganizationRepository } from '../organizations/organization.repository.js';
import type { PositionRepository } from './position.repository.js';
import type {
  CreatePositionInput,
  Position,
  PositionCriteriaInput,
  PositionWithCriteria,
  UpdatePositionPatch,
} from './position.types.js';

export interface PositionService {
  list(auth: AuthContext, organizationId: string): Promise<Position[]>;
  get(auth: AuthContext, organizationId: string, positionId: string): Promise<PositionWithCriteria>;
  create(auth: AuthContext, organizationId: string, input: CreatePositionInput): Promise<Position>;
  update(
    auth: AuthContext,
    organizationId: string,
    positionId: string,
    expectedVersion: number,
    patch: UpdatePositionPatch,
  ): Promise<Position>;
  replaceCriteria(
    auth: AuthContext,
    organizationId: string,
    positionId: string,
    expectedVersion: number,
    criteria: PositionCriteriaInput[],
  ): Promise<Position>;
}

const positionNotFound = (): AppError =>
  new AppError({ status: 404, code: 'POSITION_NOT_FOUND', message: 'Position not found.' });

const forbidden = (): AppError =>
  new AppError({
    status: 403,
    code: 'FORBIDDEN',
    message: 'You do not have permission to perform this action.',
  });

export function createPositionService(
  positionRepository: PositionRepository,
  organizationRepository: OrganizationRepository,
): PositionService {
  async function assertRole(
    auth: AuthContext,
    organizationId: string,
    allowedRoles: string[],
  ): Promise<string> {
    const role = await organizationRepository.findOwnRole(auth, organizationId);
    if (role === null || role === 'interviewer') {
      throw positionNotFound();
    }
    if (!allowedRoles.includes(role)) {
      throw forbidden();
    }
    return role;
  }

  return {
    async list(auth, organizationId) {
      await assertRole(auth, organizationId, ['owner', 'admin', 'recruiter', 'viewer']);
      return positionRepository.listByOrganization(auth, organizationId);
    },

    async get(auth, organizationId, positionId) {
      const role = await assertRole(auth, organizationId, [
        'owner',
        'admin',
        'recruiter',
        'viewer',
      ]);
      const result = await positionRepository.findById(auth, organizationId, positionId);
      if (result === null) {
        throw positionNotFound();
      }
      if (role === 'viewer' && result.status === 'draft') {
        throw positionNotFound();
      }
      return result;
    },

    async create(auth, organizationId, input) {
      await assertRole(auth, organizationId, ['owner', 'admin', 'recruiter']);
      return positionRepository.create(auth, organizationId, input);
    },

    async update(auth, organizationId, positionId, expectedVersion, patch) {
      await assertRole(auth, organizationId, ['owner', 'admin', 'recruiter']);
      return positionRepository.update(auth, organizationId, positionId, expectedVersion, patch);
    },

    async replaceCriteria(auth, organizationId, positionId, expectedVersion, criteria) {
      await assertRole(auth, organizationId, ['owner', 'admin', 'recruiter']);
      return positionRepository.replaceCriteria(
        auth,
        organizationId,
        positionId,
        expectedVersion,
        criteria,
      );
    },
  };
}
