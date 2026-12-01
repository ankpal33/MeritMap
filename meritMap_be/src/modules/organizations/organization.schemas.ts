import { z } from 'zod';

const NO_CONTROL_CHARS = /^[^\p{Cc}]*$/u;

export const organizationName = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .refine((value) => NO_CONTROL_CHARS.test(value), 'Must not contain control characters.');

export const organizationSlug = z
  .string()
  .min(3)
  .max(50)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, digits and single hyphens.');

const organizationIdParams = z.strictObject({ organizationId: z.uuid() });

export const createOrganizationSchemas = {
  // Strict: any attempt to send `ownerId`, `createdBy`, `role`, etc. is rejected, not ignored.
  body: z.strictObject({ name: organizationName, slug: organizationSlug }),
} as const;

export const organizationIdSchemas = { params: organizationIdParams } as const;
