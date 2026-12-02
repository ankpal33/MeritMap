import express, { type Express, type RequestHandler, type Router } from 'express';
import helmet from 'helmet';
import { createCorsMiddleware } from './config/cors.js';
import type { AppConfig } from './config/env.js';
import type { Logger } from './config/logger.js';
import { createErrorHandler } from './middleware/errorHandler.js';
import { createHttpLogger } from './middleware/httpLogger.js';
import { notFound } from './middleware/notFound.js';
import { createApiRateLimiter } from './middleware/rateLimit.js';
import { requestId } from './middleware/requestId.js';
import { createHealthRouter } from './modules/health/health.routes.js';
import { createHealthService } from './modules/health/health.service.js';
import { createAuthenticate } from './modules/auth/authenticate.js';
import { createSupabaseTokenVerifier, type TokenVerifier } from './modules/auth/tokenVerifier.js';
import { createOrganizationRouter } from './modules/organizations/organization.routes.js';
import {
  createSupabaseOrganizationRepository,
  type OrganizationRepository,
} from './modules/organizations/organization.repository.js';
import { createOrganizationService } from './modules/organizations/organization.service.js';
import { createProfileRouter } from './modules/profiles/profile.routes.js';
import {
  createSupabaseProfileRepository,
  type ProfileRepository,
} from './modules/profiles/profile.repository.js';
import { createProfileService } from './modules/profiles/profile.service.js';
import { createPositionRouter } from './modules/positions/position.routes.js';
import {
  createSupabasePositionRepository,
  type PositionRepository,
} from './modules/positions/position.repository.js';
import { createPositionService } from './modules/positions/position.service.js';
import { createUserClientFactory } from './services/supabase/userClient.js';

export const API_PREFIX = '/api/v1';
export const JSON_BODY_LIMIT = '100kb';

export interface AppDependencies {
  readonly config: AppConfig;
  readonly logger: Logger;
  /** Override the API rate limiter (tests). Defaults to the conservative in-memory limiter. */
  readonly rateLimiter?: RequestHandler;
  /** Extra routers mounted under `/api/v1`. Used by tests to exercise the real middleware stack. */
  readonly extraApiRouters?: readonly Router[];
  /**
   * Overrides for the authentication and persistence ports (tests). When omitted they are built
   * from `config.supabase`. When neither is available the protected routes are NOT mounted, so
   * they answer 404 rather than running without authentication (fail closed).
   */
  readonly tokenVerifier?: TokenVerifier;
  readonly profileRepository?: ProfileRepository;
  readonly organizationRepository?: OrganizationRepository;
  readonly positionRepository?: PositionRepository;
}

/**
 * Builds the Express application. It never calls `listen()`, so tests can import it without
 * opening a network port. The listener lifecycle lives in `server.ts`.
 *
 * Order matters: request ID and logging come first so every response (including 404, 429 and
 * errors) is correlated and logged; CORS runs before rate limiting so rejected-origin and
 * preflight behaviour is consistent; the error handler is last.
 *
 * Security notes:
 * - `trust proxy` is intentionally NOT configured. Enabling it without a documented deployment
 *   topology would let clients spoof their IP via `X-Forwarded-For`.
 * - Helmet runs with its defaults. A tailored Content-Security-Policy is deferred to the
 *   deployment/security phase, because the front end currently loads a PDF.js worker from a CDN
 *   and avatar images from third-party hosts. This API serves only JSON.
 */
export function createApp(dependencies: AppDependencies): Express {
  const { config, logger } = dependencies;
  const app = express();

  app.disable('x-powered-by');

  app.use(requestId);
  app.use(createHttpLogger(logger));
  app.use(helmet());
  app.use(createCorsMiddleware(config.frontendOrigins));
  app.use(dependencies.rateLimiter ?? createApiRateLimiter());
  app.use(express.json({ limit: JSON_BODY_LIMIT, strict: true }));

  const api = express.Router();
  api.use(createHealthRouter(createHealthService(config.nodeEnv)));

  const userClients =
    config.supabase === undefined ? undefined : createUserClientFactory(config.supabase);
  const verifier =
    dependencies.tokenVerifier ??
    (config.supabase === undefined ? undefined : createSupabaseTokenVerifier(config.supabase));
  const profileRepository =
    dependencies.profileRepository ??
    (userClients === undefined ? undefined : createSupabaseProfileRepository(userClients));
  const organizationRepository =
    dependencies.organizationRepository ??
    (userClients === undefined ? undefined : createSupabaseOrganizationRepository(userClients));
  const positionRepository =
    dependencies.positionRepository ??
    (userClients === undefined ? undefined : createSupabasePositionRepository(userClients));

  if (verifier !== undefined) {
    const authenticate = createAuthenticate(verifier);
    if (profileRepository !== undefined) {
      api.use(createProfileRouter(createProfileService(profileRepository), authenticate));
    }
    if (organizationRepository !== undefined) {
      api.use(
        createOrganizationRouter(createOrganizationService(organizationRepository), authenticate),
      );
    }
    if (positionRepository !== undefined && organizationRepository !== undefined) {
      api.use(
        createPositionRouter(
          createPositionService(positionRepository, organizationRepository),
          authenticate,
        ),
      );
    }
  } else {
    logger.warn('Supabase is not configured: authenticated routes are disabled');
  }
  for (const router of dependencies.extraApiRouters ?? []) {
    api.use(router);
  }
  app.use(API_PREFIX, api);

  app.use(notFound);
  app.use(createErrorHandler({ logger, nodeEnv: config.nodeEnv }));

  return app;
}
