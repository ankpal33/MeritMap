import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { z } from 'zod';
import { AppError } from '../utils/AppError.js';

export type RequestPart = 'params' | 'query' | 'body';
export type RequestSchemas = Partial<Record<RequestPart, z.ZodType>>;

/** The parsed (and possibly transformed) output of each schema that was supplied. */
export type Validated<S extends RequestSchemas> = {
  [K in keyof S]: S[K] extends z.ZodType ? z.output<S[K]> : never;
};

export interface FieldError {
  readonly location: RequestPart | 'request';
  readonly path: string;
  readonly message: string;
}

const PARTS: readonly RequestPart[] = ['params', 'query', 'body'];
const MAX_FIELD_ERRORS = 20;
const MAX_MESSAGE_LENGTH = 200;
const VALIDATED_LOCALS_KEY = 'validated';

function pathToString(path: readonly PropertyKey[]): string {
  return path
    .map((key) => (typeof key === 'symbol' ? (key.description ?? 'symbol') : String(key)))
    .join('.');
}

function safeMessage(issue: z.ZodError['issues'][number]): string {
  // Zod's default regex message echoes the pattern, which is internal schema detail.
  if (issue.code === 'invalid_format' && issue.format === 'regex') {
    return 'Invalid format.';
  }
  return issue.message.slice(0, MAX_MESSAGE_LENGTH);
}

/**
 * Converts a ZodError into a bounded list of public field errors.
 * Never includes the submitted values, regex patterns, stack traces or schema structure.
 */
export function formatZodIssues(error: z.ZodError, location: FieldError['location']): FieldError[] {
  const fields: FieldError[] = [];
  for (const issue of error.issues) {
    if (issue.code === 'unrecognized_keys') {
      // Client-supplied key names are attacker-controlled and unbounded, so they are never
      // echoed, neither in the message nor in the path. Report the parent object only.
      fields.push({
        location,
        path: pathToString(issue.path),
        message: 'Unknown fields are not allowed.',
      });
    } else {
      fields.push({ location, path: pathToString(issue.path), message: safeMessage(issue) });
    }
    if (fields.length >= MAX_FIELD_ERRORS) break;
  }
  return fields.slice(0, MAX_FIELD_ERRORS);
}

export function validationAppError(fields: readonly FieldError[]): AppError {
  return new AppError({
    status: 400,
    code: 'VALIDATION_ERROR',
    message: 'Request validation failed.',
    details: { fields },
  });
}

/**
 * Validates `params`, `query` and/or `body` against Zod schemas (use `.strict()` objects to
 * reject unknown fields). All parts are checked and errors are reported together.
 *
 * Express 5 makes `req.query` read-only, so parsed output is stored on `res.locals` and read
 * through `getValidated`. Raw `req.*` values must not be used after validation.
 */
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const fields: FieldError[] = [];
    const output: Partial<Record<RequestPart, unknown>> = {};

    for (const part of PARTS) {
      const schema = schemas[part];
      if (schema === undefined) continue;

      const result = schema.safeParse(req[part]);
      if (result.success) {
        output[part] = result.data;
      } else {
        fields.push(...formatZodIssues(result.error, part));
      }
    }

    if (fields.length > 0) {
      next(validationAppError(fields.slice(0, MAX_FIELD_ERRORS)));
      return;
    }

    res.locals[VALIDATED_LOCALS_KEY] = output;
    next();
  };
}

/**
 * Reads the output stored by `validate`. Pass the same schemas as the type argument so the
 * result is typed from them: `getValidated<typeof schemas>(res)`.
 */
export function getValidated<S extends RequestSchemas>(res: Response): Validated<S> {
  const stored: unknown = res.locals[VALIDATED_LOCALS_KEY];
  if (typeof stored !== 'object' || stored === null) {
    throw new Error('getValidated() called on a route without validate() middleware.');
  }
  return stored as Validated<S>;
}
