import type { z } from 'zod';
import { AppError } from '../../utils/AppError.js';

/**
 * Parses data returned by the database against a schema. Database rows are `unknown` to the
 * type system (the Supabase client is untyped here), so every row is validated before use.
 * A shape mismatch is a server fault: it is logged via `cause` and returned as a generic 500.
 */
export function parseRows<S extends z.ZodType>(
  schema: S,
  data: unknown,
  context: string,
): z.output<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError({
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
      cause: new Error(`Unexpected database response shape: ${context}`, { cause: result.error }),
    });
  }
  return result.data;
}
