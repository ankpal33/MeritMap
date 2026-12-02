import { apiGet, apiPatch, apiPost, apiPut, type ApiClient } from './apiClient';
import { invalidRequestError, invalidResponseError } from './apiErrors';

export const POSITION_STATUSES = ['draft', 'open', 'paused', 'closed', 'archived'] as const;
export type PositionStatus = (typeof POSITION_STATUSES)[number];

export const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const WORKPLACE_TYPES = ['On-site', 'Hybrid', 'Remote'] as const;
export type WorkplaceType = (typeof WORKPLACE_TYPES)[number];

export const CRITERIA_CATEGORIES = [
  'technical',
  'behavioral',
  'domain',
  'leadership',
  'custom',
] as const;
export type CriteriaCategory = (typeof CRITERIA_CATEGORIES)[number];

export const SUGGESTED_DEPARTMENTS = [
  'Engineering',
  'Product',
  'Design',
  'Marketing',
  'Sales',
  'Operations',
  'People & HR',
] as const;

export interface PositionCriteria {
  readonly id: string;
  readonly positionId: string;
  readonly organizationId: string;
  readonly name: string;
  readonly description: string | null;
  readonly weight: number;
  readonly category: CriteriaCategory;
  readonly evaluationGuide: string | null;
  readonly createdAt: string;
}

export interface PositionCriteriaInput {
  readonly name: string;
  readonly description?: string | null | undefined;
  readonly weight: number;
  readonly category?: CriteriaCategory | undefined;
  readonly evaluationGuide?: string | null | undefined;
}

export interface Position {
  readonly id: string;
  readonly organizationId: string;
  readonly title: string;
  readonly department: string;
  readonly employmentType: EmploymentType;
  readonly workplaceType: WorkplaceType;
  readonly location: string;
  readonly minYearsExperience: number;
  readonly maxYearsExperience: number;
  readonly vacancies: number;
  readonly hiringManagerName: string | null;
  readonly description: string | null;
  readonly summary: string | null;
  readonly responsibilities: readonly string[];
  readonly qualifications: readonly string[];
  readonly preferredQualifications: readonly string[];
  readonly requiredSkills: readonly string[];
  readonly preferredSkills: readonly string[];
  readonly status: PositionStatus;
  readonly previousStatus: 'draft' | 'closed' | null;
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly archivedAt: string | null;
  readonly createdBy: string;
}

export interface PositionWithCriteria extends Position {
  readonly criteria: readonly PositionCriteria[];
}

export interface CreatePositionInput {
  readonly title: string;
  readonly department: string;
  readonly employmentType?: EmploymentType | undefined;
  readonly workplaceType?: WorkplaceType | undefined;
  readonly location?: string | undefined;
  readonly minYearsExperience?: number | undefined;
  readonly maxYearsExperience?: number | undefined;
  readonly vacancies?: number | undefined;
  readonly hiringManagerName?: string | null | undefined;
  readonly description?: string | null | undefined;
  readonly summary?: string | null | undefined;
  readonly responsibilities?: readonly string[] | undefined;
  readonly qualifications?: readonly string[] | undefined;
  readonly preferredQualifications?: readonly string[] | undefined;
  readonly requiredSkills?: readonly string[] | undefined;
  readonly preferredSkills?: readonly string[] | undefined;
}

export interface UpdatePositionPatch {
  readonly title?: string | undefined;
  readonly department?: string | undefined;
  readonly employmentType?: EmploymentType | undefined;
  readonly workplaceType?: WorkplaceType | undefined;
  readonly location?: string | undefined;
  readonly minYearsExperience?: number | undefined;
  readonly maxYearsExperience?: number | undefined;
  readonly vacancies?: number | undefined;
  readonly hiringManagerName?: string | null | undefined;
  readonly description?: string | null | undefined;
  readonly summary?: string | null | undefined;
  readonly responsibilities?: readonly string[] | undefined;
  readonly qualifications?: readonly string[] | undefined;
  readonly preferredQualifications?: readonly string[] | undefined;
  readonly requiredSkills?: readonly string[] | undefined;
  readonly preferredSkills?: readonly string[] | undefined;
  readonly status?: PositionStatus | undefined;
}

export interface PositionsApi {
  list(organizationId: string): Promise<Position[]>;
  create(organizationId: string, input: CreatePositionInput): Promise<Position>;
  getById(organizationId: string, positionId: string): Promise<PositionWithCriteria>;
  update(
    organizationId: string,
    positionId: string,
    expectedVersion: number,
    patch: UpdatePositionPatch,
  ): Promise<Position>;
  replaceCriteria(
    organizationId: string,
    positionId: string,
    expectedVersion: number,
    criteria: PositionCriteriaInput[],
  ): Promise<PositionWithCriteria>;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUUID(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

function parsePositionCriteria(raw: unknown): PositionCriteria {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw invalidResponseError();
  }
  const obj = raw as Record<string, unknown>;
  if (
    !isUUID(obj.id) ||
    !isUUID(obj.positionId) ||
    !isUUID(obj.organizationId) ||
    typeof obj.name !== 'string' ||
    typeof obj.weight !== 'number' ||
    typeof obj.category !== 'string' ||
    typeof obj.createdAt !== 'string'
  ) {
    throw invalidResponseError();
  }
  return {
    id: obj.id,
    positionId: obj.positionId,
    organizationId: obj.organizationId,
    name: obj.name,
    description: typeof obj.description === 'string' ? obj.description : null,
    weight: obj.weight,
    category: obj.category as CriteriaCategory,
    evaluationGuide: typeof obj.evaluationGuide === 'string' ? obj.evaluationGuide : null,
    createdAt: obj.createdAt,
  };
}

function parsePosition(raw: unknown): Position {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw invalidResponseError();
  }
  const obj = raw as Record<string, unknown>;
  if (
    !isUUID(obj.id) ||
    !isUUID(obj.organizationId) ||
    typeof obj.title !== 'string' ||
    typeof obj.department !== 'string' ||
    typeof obj.employmentType !== 'string' ||
    typeof obj.workplaceType !== 'string' ||
    typeof obj.location !== 'string' ||
    typeof obj.minYearsExperience !== 'number' ||
    typeof obj.maxYearsExperience !== 'number' ||
    typeof obj.vacancies !== 'number' ||
    typeof obj.status !== 'string' ||
    typeof obj.version !== 'number' ||
    typeof obj.createdAt !== 'string' ||
    typeof obj.updatedAt !== 'string' ||
    !isUUID(obj.createdBy)
  ) {
    throw invalidResponseError();
  }

  return {
    id: obj.id,
    organizationId: obj.organizationId,
    title: obj.title,
    department: obj.department,
    employmentType: obj.employmentType as EmploymentType,
    workplaceType: obj.workplaceType as WorkplaceType,
    location: obj.location,
    minYearsExperience: obj.minYearsExperience,
    maxYearsExperience: obj.maxYearsExperience,
    vacancies: obj.vacancies,
    hiringManagerName: typeof obj.hiringManagerName === 'string' ? obj.hiringManagerName : null,
    description: typeof obj.description === 'string' ? obj.description : null,
    summary: typeof obj.summary === 'string' ? obj.summary : null,
    responsibilities: Array.isArray(obj.responsibilities) ? (obj.responsibilities as string[]) : [],
    qualifications: Array.isArray(obj.qualifications) ? (obj.qualifications as string[]) : [],
    preferredQualifications: Array.isArray(obj.preferredQualifications)
      ? (obj.preferredQualifications as string[])
      : [],
    requiredSkills: Array.isArray(obj.requiredSkills) ? (obj.requiredSkills as string[]) : [],
    preferredSkills: Array.isArray(obj.preferredSkills) ? (obj.preferredSkills as string[]) : [],
    status: obj.status as PositionStatus,
    previousStatus:
      obj.previousStatus === 'draft' || obj.previousStatus === 'closed' ? obj.previousStatus : null,
    version: obj.version,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    archivedAt: typeof obj.archivedAt === 'string' ? obj.archivedAt : null,
    createdBy: obj.createdBy,
  };
}

function parsePositionWithCriteria(raw: unknown): PositionWithCriteria {
  const position = parsePosition(raw);
  const obj = raw as Record<string, unknown>;
  const rawCriteria = Array.isArray(obj.criteria) ? obj.criteria : [];
  const criteria = rawCriteria.map(parsePositionCriteria);
  return {
    ...position,
    criteria,
  };
}

export function createPositionsApi(
  client: Pick<ApiClient, 'get' | 'post' | 'patch' | 'put'>,
): PositionsApi {
  return {
    async list(organizationId: string): Promise<Position[]> {
      if (!isUUID(organizationId)) throw invalidRequestError();
      const raw = await client.get<unknown>(
        `/organizations/${encodeURIComponent(organizationId)}/positions`,
      );
      if (!Array.isArray(raw)) throw invalidResponseError();
      return raw.map(parsePosition);
    },

    async create(organizationId: string, input: CreatePositionInput): Promise<Position> {
      if (!isUUID(organizationId)) throw invalidRequestError();
      const raw = await client.post<unknown>(
        `/organizations/${encodeURIComponent(organizationId)}/positions`,
        input,
      );
      return parsePosition(raw);
    },

    async getById(organizationId: string, positionId: string): Promise<PositionWithCriteria> {
      if (!isUUID(organizationId) || !isUUID(positionId)) throw invalidRequestError();
      const raw = await client.get<unknown>(
        `/organizations/${encodeURIComponent(organizationId)}/positions/${encodeURIComponent(positionId)}`,
      );
      return parsePositionWithCriteria(raw);
    },

    async update(
      organizationId: string,
      positionId: string,
      expectedVersion: number,
      patch: UpdatePositionPatch,
    ): Promise<Position> {
      if (!isUUID(organizationId) || !isUUID(positionId)) throw invalidRequestError();
      const raw = await client.patch<unknown>(
        `/organizations/${encodeURIComponent(organizationId)}/positions/${encodeURIComponent(positionId)}`,
        { expectedVersion, patch },
      );
      return parsePosition(raw);
    },

    async replaceCriteria(
      organizationId: string,
      positionId: string,
      expectedVersion: number,
      criteria: PositionCriteriaInput[],
    ): Promise<PositionWithCriteria> {
      if (!isUUID(organizationId) || !isUUID(positionId)) throw invalidRequestError();
      const raw = await client.put<unknown>(
        `/organizations/${encodeURIComponent(organizationId)}/positions/${encodeURIComponent(positionId)}/criteria`,
        { expectedVersion, criteria },
      );
      return parsePositionWithCriteria(raw);
    },
  };
}

export const positionsApi = createPositionsApi({
  get: apiGet,
  post: apiPost,
  patch: apiPatch,
  put: apiPut,
});
