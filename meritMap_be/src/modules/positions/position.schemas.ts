import { z } from 'zod';
import {
  CRITERIA_CATEGORIES,
  EMPLOYMENT_TYPES,
  POSITION_STATUSES,
  WORKPLACE_TYPES,
} from './position.types.js';

// Parameter Schemas
export const organizationIdParams = z.strictObject({
  organizationId: z.uuid(),
});

export const positionIdParams = z.strictObject({
  organizationId: z.uuid(),
  positionId: z.uuid(),
});

// Reusable String & Array Field Schemas
const titleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required.')
  .max(200, 'Title cannot exceed 200 characters.');

const departmentSchema = z
  .string()
  .trim()
  .min(1, 'Department is required.')
  .max(100, 'Department cannot exceed 100 characters.');

const locationSchema = z
  .string()
  .trim()
  .min(1, 'Location is required.')
  .max(200, 'Location cannot exceed 200 characters.');

const hiringManagerNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(150, 'Hiring manager name cannot exceed 150 characters.')
  .nullable()
  .optional();

const descriptionSchema = z
  .string()
  .max(10000, 'Description cannot exceed 10000 characters.')
  .nullable()
  .optional();

const summarySchema = z
  .string()
  .max(2000, 'Summary cannot exceed 2000 characters.')
  .nullable()
  .optional();

const textArrayItemSchema = (maxLen: number) =>
  z
    .string()
    .trim()
    .min(1, 'Array items cannot be empty.')
    .max(maxLen, `Array items cannot exceed ${maxLen} characters.`);

const stringListSchema = (maxItems: number, maxItemLen: number) =>
  z
    .array(textArrayItemSchema(maxItemLen))
    .max(maxItems, `List cannot exceed ${maxItems} items.`)
    .refine((items) => new Set(items).size === items.length, 'Duplicate items are not permitted.');

// Criterion Schema
export const criterionInputSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, 'Criterion name is required.')
    .max(150, 'Criterion name cannot exceed 150 characters.'),
  description: z
    .string()
    .max(2000, 'Criterion description cannot exceed 2000 characters.')
    .nullable()
    .optional(),
  weight: z
    .number()
    .int('Weight must be an integer.')
    .min(1, 'Weight must be at least 1.')
    .max(100, 'Weight cannot exceed 100.'),
  category: z.enum(CRITERIA_CATEGORIES).default('technical'),
  evaluationGuide: z
    .string()
    .max(3000, 'Evaluation guide cannot exceed 3000 characters.')
    .nullable()
    .optional(),
});

// Create Position Schema
export const createPositionBodySchema = z
  .strictObject({
    title: titleSchema,
    department: departmentSchema,
    employmentType: z.enum(EMPLOYMENT_TYPES).default('Full-time'),
    workplaceType: z.enum(WORKPLACE_TYPES).default('Hybrid'),
    location: locationSchema.default('Remote'),
    minYearsExperience: z
      .number()
      .int()
      .min(0, 'Min experience cannot be negative.')
      .max(60, 'Min experience cannot exceed 60.')
      .default(0),
    maxYearsExperience: z
      .number()
      .int()
      .min(0, 'Max experience cannot be negative.')
      .max(60, 'Max experience cannot exceed 60.')
      .default(60),
    vacancies: z.number().int().min(1, 'Vacancies must be at least 1.').default(1),
    hiringManagerName: hiringManagerNameSchema,
    description: descriptionSchema,
    summary: summarySchema,
    responsibilities: stringListSchema(50, 1000).default([]),
    qualifications: stringListSchema(50, 1000).default([]),
    preferredQualifications: stringListSchema(50, 1000).default([]),
    requiredSkills: stringListSchema(50, 100).default([]),
    preferredSkills: stringListSchema(50, 100).default([]),
  })
  .refine(
    (data) => data.minYearsExperience <= data.maxYearsExperience,
    'Minimum experience cannot exceed maximum experience.',
  );

// Update Position Schema (with mandatory expectedVersion and non-empty patch)
export const updatePositionPatchSchema = z
  .strictObject({
    title: titleSchema.optional(),
    department: departmentSchema.optional(),
    employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
    workplaceType: z.enum(WORKPLACE_TYPES).optional(),
    location: locationSchema.optional(),
    minYearsExperience: z
      .number()
      .int()
      .min(0, 'Min experience cannot be negative.')
      .max(60, 'Min experience cannot exceed 60.')
      .optional(),
    maxYearsExperience: z
      .number()
      .int()
      .min(0, 'Max experience cannot be negative.')
      .max(60, 'Max experience cannot exceed 60.')
      .optional(),
    vacancies: z.number().int().min(1, 'Vacancies must be at least 1.').optional(),
    hiringManagerName: hiringManagerNameSchema,
    description: descriptionSchema,
    summary: summarySchema,
    responsibilities: stringListSchema(50, 1000).optional(),
    qualifications: stringListSchema(50, 1000).optional(),
    preferredQualifications: stringListSchema(50, 1000).optional(),
    requiredSkills: stringListSchema(50, 100).optional(),
    preferredSkills: stringListSchema(50, 100).optional(),
    status: z.enum(POSITION_STATUSES).optional(),
  })
  .refine(
    (data) =>
      data.minYearsExperience === undefined ||
      data.maxYearsExperience === undefined ||
      data.minYearsExperience <= data.maxYearsExperience,
    'Minimum experience cannot exceed maximum experience.',
  )
  .refine((data) => Object.keys(data).length > 0, 'Update patch cannot be empty.');

export const updatePositionBodySchema = z.strictObject({
  expectedVersion: z
    .number()
    .int('expectedVersion must be an integer.')
    .min(1, 'expectedVersion must be at least 1.'),
  patch: updatePositionPatchSchema,
});

// Replace Criteria Schema
export const replaceCriteriaBodySchema = z.strictObject({
  expectedVersion: z
    .number()
    .int('expectedVersion must be an integer.')
    .min(1, 'expectedVersion must be at least 1.'),
  criteria: z
    .array(criterionInputSchema)
    .max(30, 'Cannot exceed 30 criteria.')
    .refine(
      (items) => new Set(items.map((i) => i.name.toLowerCase())).size === items.length,
      'Duplicate criterion names are not permitted.',
    ),
});

// Endpoint Schema Bundles
export const listPositionsSchemas = {
  params: organizationIdParams,
} as const;

export const createPositionSchemas = {
  params: organizationIdParams,
  body: createPositionBodySchema,
} as const;

export const getPositionSchemas = {
  params: positionIdParams,
} as const;

export const updatePositionSchemas = {
  params: positionIdParams,
  body: updatePositionBodySchema,
} as const;

export const replaceCriteriaSchemas = {
  params: positionIdParams,
  body: replaceCriteriaBodySchema,
} as const;

// Database Row Schemas (for parseRows validation)
export const positionRowSchema = z.object({
  id: z.uuid(),
  organization_id: z.uuid(),
  title: z.string(),
  department: z.string(),
  employment_type: z.enum(EMPLOYMENT_TYPES),
  workplace_type: z.enum(WORKPLACE_TYPES),
  location: z.string(),
  min_years_experience: z.number().int(),
  max_years_experience: z.number().int(),
  vacancies: z.number().int(),
  hiring_manager_name: z.string().nullable(),
  description: z.string().nullable(),
  summary: z.string().nullable(),
  responsibilities: z.array(z.string()),
  qualifications: z.array(z.string()),
  preferred_qualifications: z.array(z.string()),
  required_skills: z.array(z.string()),
  preferred_skills: z.array(z.string()),
  status: z.enum(POSITION_STATUSES),
  previous_status: z.enum(['draft', 'closed']).nullable(),
  version: z.number().int(),
  created_at: z.string(),
  updated_at: z.string(),
  archived_at: z.string().nullable(),
  created_by: z.uuid(),
});

export const criteriaRowSchema = z.object({
  id: z.uuid(),
  position_id: z.uuid(),
  organization_id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  weight: z.number().int(),
  category: z.enum(CRITERIA_CATEGORIES),
  evaluation_guide: z.string().nullable(),
  created_at: z.string(),
});
