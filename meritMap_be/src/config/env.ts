import { z } from 'zod';

export const NODE_ENVS = ['development', 'test', 'production'] as const;
export type NodeEnv = (typeof NODE_ENVS)[number];

export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

/**
 * Supabase connection settings used by the backend.
 *
 * Only the project URL and the PUBLISHABLE (anon) key live here. The publishable key is the
 * client API key that accompanies the user's own JWT, so RLS evaluates the real user. The
 * service-role / secret key is deliberately NOT part of this configuration: no Phase 8C
 * operation needs it, and `loadEnv` actively rejects a privileged key supplied by mistake.
 */
export interface SupabaseConfig {
  readonly url: string;
  readonly publishableKey: string;
}

export interface AppConfig {
  readonly nodeEnv: NodeEnv;
  readonly port: number;
  readonly host: string;
  readonly frontendOrigins: readonly string[];
  readonly logLevel: LogLevel;
  /** Undefined when Supabase is not configured (non-production only). */
  readonly supabase: SupabaseConfig | undefined;
}

/**
 * Documented defaults. A variable that is unset or blank falls back to these values.
 * Keep in sync with `.env.example` and the README.
 */
const DEFAULTS = {
  NODE_ENV: 'development',
  PORT: '4000',
  HOST: '127.0.0.1',
  FRONTEND_ORIGINS: 'http://localhost:3000',
  LOG_LEVEL: 'info',
} as const;

/** Variables with no default: unset (or blank) means "not configured". */
const OPTIONAL_KEYS = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'] as const;

type DefaultedKey = keyof typeof DEFAULTS;
type OptionalKey = (typeof OPTIONAL_KEYS)[number];
type EnvKey = DefaultedKey | OptionalKey;
const DEFAULTED_KEYS = Object.keys(DEFAULTS) as DefaultedKey[];
const ENV_KEYS: readonly EnvKey[] = [...DEFAULTED_KEYS, ...OPTIONAL_KEYS];

/** Static, value-free descriptions used in validation errors. Never include the offending value. */
const REQUIREMENTS: Readonly<Record<EnvKey, string>> = {
  NODE_ENV: `must be one of: ${NODE_ENVS.join(', ')}`,
  PORT: 'must be an integer from 1 to 65535',
  HOST: 'must be a hostname or IP address; wildcard bind addresses (0.0.0.0, ::) are not allowed',
  FRONTEND_ORIGINS:
    'must be a comma-separated list of exact http(s) origins (scheme://host[:port], no path, no trailing slash, no wildcard)',
  LOG_LEVEL: `must be one of: ${LOG_LEVELS.join(', ')}`,
  SUPABASE_URL:
    'must be the project origin (https://<project-ref>.supabase.co; http is allowed only for localhost/127.0.0.1 outside production), with no path, credentials, query or trailing slash, and must be set together with SUPABASE_PUBLISHABLE_KEY (required in production)',
  SUPABASE_PUBLISHABLE_KEY:
    'must be the project publishable (anon) key, set together with SUPABASE_URL (required in production); secret and service_role keys are rejected',
};

const MAX_ORIGINS = 20;
const WILDCARD_HOSTS: ReadonlySet<string> = new Set(['0.0.0.0', '::', '0:0:0:0:0:0:0:0']);

function isValidOrigin(value: string): boolean {
  if (value.includes('*')) {
    return false;
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    (url.protocol === 'http:' || url.protocol === 'https:') &&
    url.username === '' &&
    url.password === '' &&
    // Requires the canonical form: no path, query, fragment, trailing slash or default port.
    url.origin === value
  );
}

const LOCAL_SUPABASE_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);

function isValidSupabaseUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  const schemeOk =
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && LOCAL_SUPABASE_HOSTS.has(url.hostname));
  return schemeOk && url.username === '' && url.password === '' && url.origin === value;
}

const PUBLISHABLE_KEY_PATTERN = /^[A-Za-z0-9._-]{20,1000}$/;

/**
 * Rejects keys that are obviously privileged. This is a guard against pasting the wrong key,
 * not a verification of the key: the publishable key is only ever sent with a user's own JWT.
 */
function isPrivilegedKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) {
    return true;
  }
  const segments = key.split('.');
  if (segments.length !== 3 || segments[1] === undefined) {
    return false;
  }
  try {
    const payload: unknown = JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf8'));
    return (
      typeof payload === 'object' &&
      payload !== null &&
      'role' in payload &&
      payload.role === 'service_role'
    );
  } catch {
    return false;
  }
}

const portSchema = z
  .string()
  .regex(/^\d{1,5}$/)
  .transform(Number)
  .pipe(z.number().int().min(1).max(65535));

const hostSchema = z
  .string()
  .max(253)
  .regex(/^[A-Za-z0-9.:_-]+$/)
  .refine((host) => !WILDCARD_HOSTS.has(host.toLowerCase()));

const originsSchema = z
  .string()
  .transform((raw) =>
    raw
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part !== ''),
  )
  .pipe(z.array(z.string().refine(isValidOrigin)).min(1).max(MAX_ORIGINS))
  .transform((origins) => [...new Set(origins)]);

const envSchema = z
  .object({
    NODE_ENV: z.enum(NODE_ENVS),
    PORT: portSchema,
    HOST: hostSchema,
    FRONTEND_ORIGINS: originsSchema,
    LOG_LEVEL: z.enum(LOG_LEVELS),
    SUPABASE_URL: z.string().refine(isValidSupabaseUrl).optional(),
    SUPABASE_PUBLISHABLE_KEY: z
      .string()
      .regex(PUBLISHABLE_KEY_PATTERN)
      .refine((key) => !isPrivilegedKey(key))
      .optional(),
  })
  .superRefine((env, ctx) => {
    const pairs = [
      ['SUPABASE_URL', env.SUPABASE_URL],
      ['SUPABASE_PUBLISHABLE_KEY', env.SUPABASE_PUBLISHABLE_KEY],
    ] as const;
    const production = env.NODE_ENV === 'production';
    const anySet = pairs.some(([, value]) => value !== undefined);
    for (const [name, value] of pairs) {
      if (value === undefined && (anySet || production)) {
        ctx.addIssue({ code: 'custom', path: [name], message: 'required' });
      }
    }
    if (production && env.SUPABASE_URL?.startsWith('http:') === true) {
      ctx.addIssue({ code: 'custom', path: ['SUPABASE_URL'], message: 'https required' });
    }
  });

function isEnvKey(key: string): key is EnvKey {
  return (ENV_KEYS as readonly string[]).includes(key);
}

export interface EnvProblem {
  readonly variable: string;
  readonly requirement: string;
}

/**
 * Thrown when the environment is invalid. It names the offending variables and the rule they
 * violate, but never includes their values.
 */
export class EnvValidationError extends Error {
  readonly problems: readonly EnvProblem[];

  constructor(variables: readonly EnvKey[]) {
    const problems = variables.map((variable) => ({
      variable,
      requirement: REQUIREMENTS[variable],
    }));
    super(
      [
        'Invalid environment configuration. See .env.example for the expected format.',
        ...problems.map((problem) => `  - ${problem.variable}: ${problem.requirement}`),
      ].join('\n'),
    );
    this.name = 'EnvValidationError';
    this.problems = problems;
  }
}

/**
 * Validates environment variables and returns a typed, frozen configuration object.
 *
 * Unset or blank variables receive the documented defaults (Supabase variables have none: they
 * are required together in production and optional otherwise). Only the variables this phase needs
 * are read; everything else in the source is ignored. The source is injectable so tests never
 * depend on (or mutate) the real `process.env`.
 */
export function loadEnv(
  source: Readonly<Record<string, string | undefined>> = process.env,
): AppConfig {
  const input: Record<string, string> = {};
  for (const key of DEFAULTED_KEYS) {
    const raw = source[key]?.trim();
    input[key] = raw === undefined || raw === '' ? DEFAULTS[key] : raw;
  }
  for (const key of OPTIONAL_KEYS) {
    const raw = source[key]?.trim();
    if (raw !== undefined && raw !== '') {
      input[key] = raw;
    }
  }

  const result = envSchema.safeParse(input);
  if (!result.success) {
    const invalid = new Set<EnvKey>();
    for (const issue of result.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && isEnvKey(key)) {
        invalid.add(key);
      }
    }
    throw new EnvValidationError(ENV_KEYS.filter((key) => invalid.has(key)));
  }

  const env = result.data;
  return Object.freeze({
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    host: env.HOST,
    frontendOrigins: Object.freeze([...env.FRONTEND_ORIGINS]),
    logLevel: env.LOG_LEVEL,
    supabase:
      env.SUPABASE_URL !== undefined && env.SUPABASE_PUBLISHABLE_KEY !== undefined
        ? Object.freeze({ url: env.SUPABASE_URL, publishableKey: env.SUPABASE_PUBLISHABLE_KEY })
        : undefined,
  });
}
