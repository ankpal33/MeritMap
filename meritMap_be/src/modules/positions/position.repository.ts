import { z } from 'zod';
import type { UserClientFactory } from '../../services/supabase/userClient.js';
import { mapDbError } from '../../services/supabase/dbErrors.js';
import { parseRows } from '../../services/supabase/rows.js';
import type { AuthContext } from '../auth/auth.types.js';
import {
  criteriaRowSchema,
  positionRowSchema,
} from './position.schemas.js';
import type {
  CreatePositionInput,
  Position,
  PositionCriteria,
  PositionCriteriaInput,
  PositionWithCriteria,
  UpdatePositionPatch,
} from './position.types.js';

export interface PositionRepository {
  listByOrganization(auth: AuthContext, organizationId: string): Promise<Position[]>;
  findById(
    auth: AuthContext,
    organizationId: string,
    positionId: string,
  ): Promise<PositionWithCriteria | null>;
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

const toPosition = (row: z.output<typeof positionRowSchema>): Position => ({
  id: row.id,
  organizationId: row.organization_id,
  title: row.title,
  department: row.department,
  employmentType: row.employment_type,
  workplaceType: row.workplace_type,
  location: row.location,
  minYearsExperience: row.min_years_experience,
  maxYearsExperience: row.max_years_experience,
  vacancies: row.vacancies,
  hiringManagerName: row.hiring_manager_name,
  description: row.description,
  summary: row.summary,
  responsibilities: row.responsibilities,
  qualifications: row.qualifications,
  preferredQualifications: row.preferred_qualifications,
  requiredSkills: row.required_skills,
  preferredSkills: row.preferred_skills,
  status: row.status,
  previousStatus: row.previous_status,
  version: row.version,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  archivedAt: row.archived_at,
  createdBy: row.created_by,
});

const toCriteria = (row: z.output<typeof criteriaRowSchema>): PositionCriteria => ({
  id: row.id,
  positionId: row.position_id,
  organizationId: row.organization_id,
  name: row.name,
  description: row.description,
  weight: row.weight,
  category: row.category,
  evaluationGuide: row.evaluation_guide,
  createdAt: row.created_at,
});

const toDbPatch = (patch: UpdatePositionPatch): Record<string, unknown> => {
  const result: Record<string, unknown> = {};
  if (patch.title !== undefined) result.title = patch.title;
  if (patch.department !== undefined) result.department = patch.department;
  if (patch.employmentType !== undefined) result.employment_type = patch.employmentType;
  if (patch.workplaceType !== undefined) result.workplace_type = patch.workplaceType;
  if (patch.location !== undefined) result.location = patch.location;
  if (patch.minYearsExperience !== undefined) result.min_years_experience = patch.minYearsExperience;
  if (patch.maxYearsExperience !== undefined) result.max_years_experience = patch.maxYearsExperience;
  if (patch.vacancies !== undefined) result.vacancies = patch.vacancies;
  if (patch.hiringManagerName !== undefined) result.hiring_manager_name = patch.hiringManagerName;
  if (patch.description !== undefined) result.description = patch.description;
  if (patch.summary !== undefined) result.summary = patch.summary;
  if (patch.responsibilities !== undefined) result.responsibilities = patch.responsibilities;
  if (patch.qualifications !== undefined) result.qualifications = patch.qualifications;
  if (patch.preferredQualifications !== undefined)
    result.preferred_qualifications = patch.preferredQualifications;
  if (patch.requiredSkills !== undefined) result.required_skills = patch.requiredSkills;
  if (patch.preferredSkills !== undefined) result.preferred_skills = patch.preferredSkills;
  if (patch.status !== undefined) result.status = patch.status;
  return result;
};

const toDbCriteriaArray = (criteria: PositionCriteriaInput[]): Record<string, unknown>[] =>
  criteria.map((c) => ({
    name: c.name,
    description: c.description ?? null,
    weight: c.weight,
    category: c.category ?? 'technical',
    evaluation_guide: c.evaluationGuide ?? null,
  }));

export function createSupabasePositionRepository(
  userClients: UserClientFactory,
): PositionRepository {
  return {
    async listByOrganization(auth, organizationId) {
      const { data, error } = await userClients(auth.accessToken)
        .from('positions')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) throw mapDbError(error, `positions.listByOrganization(${organizationId})`);
      return parseRows(
        z.array(positionRowSchema),
        data,
        `positions.listByOrganization(${organizationId})`,
      ).map(toPosition);
    },

    async findById(auth, organizationId, positionId) {
      const client = userClients(auth.accessToken);
      const [posRes, critRes] = await Promise.all([
        client
          .from('positions')
          .select('*')
          .eq('id', positionId)
          .eq('organization_id', organizationId)
          .maybeSingle(),
        client
          .from('position_criteria')
          .select('*')
          .eq('position_id', positionId)
          .eq('organization_id', organizationId)
          .order('created_at', { ascending: true }),
      ]);

      if (posRes.error) throw mapDbError(posRes.error, `positions.findById(${positionId})`);
      if (critRes.error) throw mapDbError(critRes.error, `position_criteria.findByPositionId(${positionId})`);

      if (!posRes.data) return null;

      const position = toPosition(
        parseRows(positionRowSchema, posRes.data, `positions.findById(${positionId})`),
      );
      const criteria = parseRows(
        z.array(criteriaRowSchema),
        critRes.data,
        `position_criteria.findByPositionId(${positionId})`,
      ).map(toCriteria);

      return { ...position, criteria };
    },

    async create(auth, organizationId, input) {
      const client = userClients(auth.accessToken);
      const insertPayload = {
        organization_id: organizationId,
        title: input.title,
        department: input.department,
        employment_type: input.employmentType ?? 'Full-time',
        workplace_type: input.workplaceType ?? 'Hybrid',
        location: input.location ?? 'Remote',
        min_years_experience: input.minYearsExperience ?? 0,
        max_years_experience: input.maxYearsExperience ?? 60,
        vacancies: input.vacancies ?? 1,
        hiring_manager_name: input.hiringManagerName ?? null,
        description: input.description ?? null,
        summary: input.summary ?? null,
        responsibilities: input.responsibilities ?? [],
        qualifications: input.qualifications ?? [],
        preferred_qualifications: input.preferredQualifications ?? [],
        required_skills: input.requiredSkills ?? [],
        preferred_skills: input.preferredSkills ?? [],
      };

      const { data, error } = await client
        .from('positions')
        .insert(insertPayload)
        .select('*')
        .single();

      if (error) throw mapDbError(error, `positions.create(${organizationId})`);
      return toPosition(parseRows(positionRowSchema, data, `positions.create(${organizationId})`));
    },

    async update(auth, organizationId, positionId, expectedVersion, patch) {
      const client = userClients(auth.accessToken);
      const dbPatch = toDbPatch(patch);

      const response = await client.rpc('update_position', {
        p_position_id: positionId,
        p_expected_version: expectedVersion,
        p_patch: dbPatch,
      });

      if (response.error) {
        throw mapDbError(response.error, `positions.update(${organizationId}/${positionId})`);
      }

      return toPosition(
        parseRows(positionRowSchema, response.data, `positions.update(${organizationId}/${positionId})`),
      );
    },

    async replaceCriteria(auth, organizationId, positionId, expectedVersion, criteria) {
      const client = userClients(auth.accessToken);
      const dbCriteria = toDbCriteriaArray(criteria);

      const response = await client.rpc('replace_position_criteria', {
        p_position_id: positionId,
        p_expected_version: expectedVersion,
        p_criteria: dbCriteria,
      });

      if (response.error) {
        throw mapDbError(response.error, `positions.replaceCriteria(${organizationId}/${positionId})`);
      }

      return toPosition(
        parseRows(positionRowSchema, response.data, `positions.replaceCriteria(${organizationId}/${positionId})`),
      );
    },
  };
}
