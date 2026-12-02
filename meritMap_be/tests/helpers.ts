import { Writable } from 'node:stream';
import type { Express, Router } from 'express';
import type { TokenVerifier } from '../src/modules/auth/tokenVerifier.js';
import type { OrganizationRepository } from '../src/modules/organizations/organization.repository.js';
import type { PositionRepository } from '../src/modules/positions/position.repository.js';
import type { ProfileRepository } from '../src/modules/profiles/profile.repository.js';
import { createApp } from '../src/app.js';
import { loadEnv, type AppConfig } from '../src/config/env.js';
import { createLogger } from '../src/config/logger.js';

/** Collects Pino output so tests can assert on what is (and is not) logged. */
export interface LogCapture {
  readonly stream: Writable;
  /** Raw text written so far. */
  text(): string;
  /** Parsed JSON log lines. */
  lines(): Record<string, unknown>[];
}

export function createLogCapture(): LogCapture {
  const chunks: string[] = [];
  const stream = new Writable({
    write(chunk: Buffer | string, _encoding, callback) {
      chunks.push(chunk.toString());
      callback();
    },
  });
  return {
    stream,
    text: () => chunks.join(''),
    lines: () =>
      chunks
        .join('')
        .split('\n')
        .filter((line) => line.trim() !== '')
        .map((line) => JSON.parse(line) as Record<string, unknown>),
  };
}

export function testConfig(overrides: Partial<Record<string, string>> = {}): AppConfig {
  // Never reads process.env: the source is an explicit object.
  return loadEnv({ NODE_ENV: 'test', LOG_LEVEL: 'info', ...overrides });
}

export interface TestApp {
  readonly app: Express;
  readonly config: AppConfig;
  readonly logs: LogCapture;
}

export function buildTestApp(
  options: {
    env?: Partial<Record<string, string>>;
    routers?: readonly Router[];
    tokenVerifier?: TokenVerifier;
    profileRepository?: ProfileRepository;
    organizationRepository?: OrganizationRepository;
    positionRepository?: PositionRepository;
  } = {},
): TestApp {
  const config = testConfig(options.env);
  const logs = createLogCapture();
  const logger = createLogger(config, logs.stream);
  // A generous limiter keeps unrelated tests from tripping the real default.
  const app = createApp({
    config,
    logger,
    rateLimiter: (_req, _res, next) => {
      next();
    },
    ...(options.routers === undefined ? {} : { extraApiRouters: options.routers }),
    ...(options.tokenVerifier === undefined ? {} : { tokenVerifier: options.tokenVerifier }),
    ...(options.profileRepository === undefined
      ? {}
      : { profileRepository: options.profileRepository }),
    ...(options.organizationRepository === undefined
      ? {}
      : { organizationRepository: options.organizationRepository }),
    ...(options.positionRepository === undefined
      ? {}
      : { positionRepository: options.positionRepository }),
  });
  return { app, config, logs };
}

/** Returns the X-Request-ID response header as a string, failing loudly if it is missing. */
export function requestIdOf(response: { headers: Record<string, unknown> }): string {
  const value = response.headers['x-request-id'];
  if (typeof value !== 'string') {
    throw new Error('Response is missing the X-Request-ID header');
  }
  return value;
}
