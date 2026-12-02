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

export interface PositionCriteria {
  id: string;
  positionId: string;
  organizationId: string;
  name: string;
  description: string | null;
  weight: number;
  category: CriteriaCategory;
  evaluationGuide: string | null;
  createdAt: string;
}

export interface PositionCriteriaInput {
  name: string;
  description?: string | null | undefined;
  weight: number;
  category?: CriteriaCategory | undefined;
  evaluationGuide?: string | null | undefined;
}

export interface Position {
  id: string;
  organizationId: string;
  title: string;
  department: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  location: string;
  minYearsExperience: number;
  maxYearsExperience: number;
  vacancies: number;
  hiringManagerName: string | null;
  description: string | null;
  summary: string | null;
  responsibilities: string[];
  qualifications: string[];
  preferredQualifications: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  status: PositionStatus;
  previousStatus: 'draft' | 'closed' | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  createdBy: string;
}

export interface PositionWithCriteria extends Position {
  criteria: PositionCriteria[];
}

export interface CreatePositionInput {
  title: string;
  department: string;
  employmentType?: EmploymentType | undefined;
  workplaceType?: WorkplaceType | undefined;
  location?: string | undefined;
  minYearsExperience?: number | undefined;
  maxYearsExperience?: number | undefined;
  vacancies?: number | undefined;
  hiringManagerName?: string | null | undefined;
  description?: string | null | undefined;
  summary?: string | null | undefined;
  responsibilities?: string[] | undefined;
  qualifications?: string[] | undefined;
  preferredQualifications?: string[] | undefined;
  requiredSkills?: string[] | undefined;
  preferredSkills?: string[] | undefined;
}

export interface UpdatePositionPatch {
  title?: string | undefined;
  department?: string | undefined;
  employmentType?: EmploymentType | undefined;
  workplaceType?: WorkplaceType | undefined;
  location?: string | undefined;
  minYearsExperience?: number | undefined;
  maxYearsExperience?: number | undefined;
  vacancies?: number | undefined;
  hiringManagerName?: string | null | undefined;
  description?: string | null | undefined;
  summary?: string | null | undefined;
  responsibilities?: string[] | undefined;
  qualifications?: string[] | undefined;
  preferredQualifications?: string[] | undefined;
  requiredSkills?: string[] | undefined;
  preferredSkills?: string[] | undefined;
  status?: PositionStatus | undefined;
}

export interface UpdatePositionRequest {
  expectedVersion: number;
  patch: UpdatePositionPatch;
}

export interface ReplaceCriteriaRequest {
  expectedVersion: number;
  criteria: PositionCriteriaInput[];
}
