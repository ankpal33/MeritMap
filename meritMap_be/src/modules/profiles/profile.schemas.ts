import { z } from 'zod';

const NO_CONTROL_CHARS = /^[^\p{Cc}]*$/u;

const fullName = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine((value) => NO_CONTROL_CHARS.test(value), 'Must not contain control characters.');

const avatarUrl = z
  .string()
  .max(2048)
  .refine(
    (value) => /^https:\/\/[^\s\p{Cc}]+$/u.test(value) && URL.canParse(value),
    'Must be an https URL.',
  );

/**
 * PATCH /profile/me body. `.strict()` rejects every other key (id, email, role, organization,
 * membership, createdAt, ...), so protected fields cannot be written even by accident.
 */
export const updateProfileSchemas = {
  body: z
    .strictObject({
      fullName: fullName.nullable().optional(),
      avatarUrl: avatarUrl.nullable().optional(),
    })
    .refine((body) => body.fullName !== undefined || body.avatarUrl !== undefined, {
      error: 'At least one field is required.',
    }),
} as const;
