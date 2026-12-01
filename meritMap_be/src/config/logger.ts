import { pino, type DestinationStream, type Logger } from 'pino';
import type { AppConfig } from './env.js';
export type { Logger } from 'pino';

/**
 * Defence in depth. The HTTP logger only ever logs an allowlisted set of fields, so these paths
 * should never match anything in practice. They protect against a future call site that logs a
 * request, response, header map or credential-bearing object by mistake.
 */
export const REDACT_PATHS: readonly string[] = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["set-cookie"]',
  'res.headers["set-cookie"]',
  'headers.authorization',
  'headers.cookie',
  'headers["set-cookie"]',
  'authorization',
  'cookie',
  'password',
  'token',
  '*.authorization',
  '*.cookie',
  '*.password',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.secret',
  '*.apiKey',
  '*.apikey',
  '*.access_token',
  '*.refresh_token',
  '*.publishableKey',
  'req.headers.apikey',
  'headers.apikey',
];

/**
 * Creates the structured (JSON) application logger.
 * `destination` exists so tests can capture output; production writes to stdout.
 */
export function createLogger(
  config: Pick<AppConfig, 'logLevel'>,
  destination?: DestinationStream,
): Logger {
  return pino(
    {
      level: config.logLevel,
      base: { service: 'meritmap-api' },
      timestamp: pino.stdTimeFunctions.isoTime,
      redact: { paths: [...REDACT_PATHS], censor: '[REDACTED]' },
      serializers: { err: pino.stdSerializers.err },
    },
    destination,
  );
}
