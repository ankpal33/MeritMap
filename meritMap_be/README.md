# MeritMap Backend (`meritMap_be`)

Node.js + Express + TypeScript API for MeritMap.

> **Status: Phase 8C (Supabase, authentication and multi-tenant foundation).** The code, SQL
> migrations and tests are written, but **the migrations have not been applied to any Supabase
> project and the backend has not been run against a real one**. It has no hiring modules, no real
> AI provider, no production deployment configuration, and uses an **in-memory rate limiter that is
> not production-ready for multiple instances**. It must not be exposed to the internet or used
> with real candidate data.

See [`docs/architecture/ADR-001-system-architecture.md`](docs/architecture/ADR-001-system-architecture.md)
for the approved architecture, and the [root README](../README.md) for the whole repository.

## Purpose

The backend will own: JWT verification, organization and role checks, request validation,
server-side scoring, AI orchestration, candidate portal sessions and database migrations.
Phase 8B provided the foundation (configuration validation, structured logging, security
middleware, error handling, health). Phase 8C adds Supabase Auth token verification, user profiles,
organizations, memberships and database-enforced tenant isolation. See
[ADR-002](docs/architecture/ADR-002-permission-matrix.md) for the role matrix and
[`supabase/README.md`](supabase/README.md) for applying the migrations.

## Requirements

- **Node.js 22.21.1** (see the repository root [`.nvmrc`](../.nvmrc)). `package.json` restricts
  `engines.node` to `>=22.21.1 <23`.
- npm (bundled with Node 22).

```bash
nvm use            # from the repository root, selects 22.21.1
node --version     # v22.21.1
```

## Installation

```bash
cd meritMap_be
npm ci             # reproducible install from package-lock.json
```

Use `npm install` only when you intend to change dependencies. All dependency versions are pinned
exactly (no `^` or `~`); do not loosen them. Review and scan dependencies before changing them.

## Environment setup

```bash
cp .env.example .env
```

`.env` is git-ignored. **Never commit real environment files or put secrets in `.env.example`.**
Node loads `.env` natively through `--env-file-if-exists`; there is no `dotenv` dependency, and the
server starts with defaults if `.env` is absent.

| Variable                   | Default                 | Rule                                                                                                     |
| -------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                 | `development`           | `development`, `test` or `production`                                                                    |
| `PORT`                     | `4000`                  | Integer 1 to 65535                                                                                       |
| `HOST`                     | `127.0.0.1`             | Hostname or IP. `0.0.0.0` and `::` are rejected. Do not bind all interfaces without a documented reason. |
| `FRONTEND_ORIGINS`         | `http://localhost:3000` | Comma-separated exact `http(s)` origins: no path, trailing slash, wildcard, credentials or default port  |
| `LOG_LEVEL`                | `info`                  | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`                                           |
| `SUPABASE_URL`             | none                    | `https://<project-ref>.supabase.co`, exact origin. `http` only for localhost outside production          |
| `SUPABASE_PUBLISHABLE_KEY` | none                    | Publishable (anon) key. Secret and `service_role` keys are **rejected**                                  |

Unset or blank variables use the default. Invalid values stop the server at startup with a message
that names the variable and the rule, and **never prints the value**.

`SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` must be set **together**, and are **required in
production** (https only). Outside production, leaving both unset keeps the server running but
**does not mount** the authenticated routes (they answer `404`), so the API can never run
unprotected by misconfiguration. There is deliberately **no service-role variable**: no 8C
operation needs one, and the key is not read even if present.

## Commands

Run from `meritMap_be/`.

| Command                | Purpose                                                                      |
| ---------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`          | Start with `tsx watch` and `--env-file-if-exists=.env` (restarts on changes) |
| `npm run build`        | Compile `src/` to `dist/` using `tsconfig.build.json`                        |
| `npm start`            | Run the compiled server: `node --env-file-if-exists=.env dist/server.js`     |
| `npm run typecheck`    | Type-check source and tests without emitting                                 |
| `npm run lint`         | ESLint (type-aware, strict)                                                  |
| `npm run format`       | Prettier, write                                                              |
| `npm run format:check` | Prettier, check only                                                         |
| `npm test`             | Vitest, single run                                                           |
| `npm run test:watch`   | Vitest, watch mode                                                           |

Production-style run:

```bash
npm run build && npm start
```

`dist/` is git-ignored. Both run commands need no network access beyond the listening socket.

## Health endpoint

`GET /api/v1/health`

```json
{
  "status": "ok",
  "service": "meritmap-api",
  "environment": "development",
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

This reports **application process health only**. It does not check, and says nothing about,
Supabase or any database, because none is integrated yet. A separate readiness check will be added
when dependencies exist. The response contains no secrets, environment dump, paths or stack traces.

```bash
curl -i http://127.0.0.1:4000/api/v1/health
```

## Error responses

Every error uses one shape. `requestId` also appears in the `X-Request-ID` header.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "requestId": "b3f1c0de-0000-4000-8000-000000000000",
    "details": { "fields": [{ "location": "body", "path": "email", "message": "Invalid email" }] }
  }
}
```

Stack traces, error causes and unexpected-error messages are logged server-side only and are never
returned, in any environment. Stable codes in use: `VALIDATION_ERROR`, `NOT_FOUND`, `RATE_LIMITED`,
`CORS_ORIGIN_NOT_ALLOWED`, `MALFORMED_REQUEST`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`,
`INTERNAL_ERROR`.

## CORS

- Allowed origins come only from `FRONTEND_ORIGINS` and must match **exactly**. There is no
  wildcard and no origin reflection.
- A request from any other origin, including preflights, gets `403 CORS_ORIGIN_NOT_ALLOWED`.
- Requests with no `Origin` header (curl, server-to-server) are not CORS requests and pass through.
- `Authorization`, `Content-Type` and `X-Request-ID` are the only allowed request headers.
- **Credentialed CORS is not enabled.** No cookies are used: the browser sends its Supabase access
  token as a `Bearer` header, so there is no ambient credential for CSRF to abuse.

## Current middleware (in order)

1. **Request ID.** `crypto.randomUUID()`. A client `X-Request-ID` is accepted only if it is 8 to 64
   characters of `A-Z a-z 0-9 . _ -`; otherwise it is replaced. Returned in `X-Request-ID`.
2. **HTTP logger.** Pino JSON, one line per request: method, route _pattern_, status, duration and
   request ID. It does **not** log bodies, headers, query strings, raw URLs or IP addresses.
   Sensitive keys are also redacted as defence in depth.
3. **Helmet**, with defaults. A tailored Content-Security-Policy is **deferred** to the
   deployment/security phase, because the existing front end loads a PDF.js worker from a CDN and
   avatars from third-party hosts. This API serves only JSON.
4. **CORS allowlist** (above).
5. **Rate limiter.** `express-rate-limit`, 120 requests per minute per client address, standard
   `RateLimit` headers, JSON `429`. **In-memory store: single instance, development only.**
6. **JSON body parser**, 100 kb limit. Malformed JSON returns `400`; oversized bodies return `413`.
7. Routes under `/api/v1`. Protected routes apply **`authenticate` per route** (never a blanket
   `router.use`, so a new route cannot silently inherit or skip it). Then **not-found** (`404`),
   then the **central error handler**.

`validate({ params, query, body })` is a reusable Zod middleware. It returns `400` with field-level messages, and never echoes submitted values, unknown key
names, regex patterns or schema details. Use `.strict()` schemas.

`trust proxy` is intentionally not configured. Do not enable it until a deployment topology is
documented, otherwise clients can spoof their IP through `X-Forwarded-For`.

## Authentication and tenancy (Phase 8C)

**Identity.** `authenticate` extracts a `Bearer` token and verifies it with Supabase's
`auth.getClaims()`: asymmetric signing keys are checked locally against the project's JWKS; a legacy
shared-secret project is confirmed by the Auth server. Expired tokens are rejected, the backend
never decodes-and-trusts, and no JWT cryptography is hand-written. It then requires the expected
issuer, `aud=authenticated`, `role=authenticated` (so the anon and service-role keys are rejected),
a UUID `sub`, and a non-anonymous user. Missing, malformed, forged and expired tokens all get the
same `401`; if verification itself is unreachable the request fails closed with `503`. Identity is
taken **only** from the verified token, never from the body, query, params or any other header.

**Authorization.** Every database call uses a **user-scoped** Supabase client: the publishable key
as `apikey` and the caller's own JWT as the bearer, so PostgreSQL evaluates RLS as that user. There
is no administrative client in this phase. Organization membership and role are enforced by RLS
policies and triggers (see the migrations and ADR-002), not by trusting request data.

| Method and path                                     | Who           | Result                                                    |
| --------------------------------------------------- | ------------- | --------------------------------------------------------- |
| `GET /api/v1/profile/me`                            | authenticated | Own profile                                               |
| `PATCH /api/v1/profile/me`                          | authenticated | Updates `fullName` / `avatarUrl` only; other keys are 400 |
| `GET /api/v1/organizations`                         | authenticated | Organizations with an active membership, plus your role   |
| `POST /api/v1/organizations`                        | authenticated | Creates it and your owner membership atomically (`201`)   |
| `GET /api/v1/organizations/:organizationId`         | active member | The organization; identical `404` for non-members         |
| `GET /api/v1/organizations/:organizationId/members` | active member | Owner/admin: full roster. Others: own row only            |

Member objects contain `id`, `userId`, `role`, `status`, `createdAt` only. No membership
management endpoints exist yet; the privilege-escalation rules are enforced in SQL regardless.

## Project layout

```text
src/
  config/       env.ts (Zod-validated config), cors.ts, logger.ts
  middleware/   requestId, httpLogger, rateLimit, validate, notFound, errorHandler
  modules/
    health/         routes, controller, service
    auth/           tokenVerifier, authenticate, typed auth context
    profiles/       routes, controller, service, repository, schemas
    organizations/  routes, controller, service, repository, schemas
  services/supabase/  userClient (user-scoped only), dbErrors, rows
  utils/        AppError.ts
  app.ts        createApp(): builds the Express app, never calls listen()
  server.ts     loads config, listens, handles SIGTERM/SIGINT and graceful shutdown
tests/          Vitest + Supertest (no network, Supabase or secrets required)
supabase/       migrations/ (forward-only SQL), preflight/ (read-only inspection), README
docs/architecture/
```

## Testing

```bash
npm test
```

Four kinds of test, which prove different things:

| Kind               | Files                                                     | Proves                                                                                      |
| ------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Unit**           | `env`, `validation`, `errorHandler`                       | Config rules, validation and error mapping                                                  |
| **Real crypto**    | `auth.test.ts`                                            | The production verifier checks real ES256 signatures against a served JWKS (local test key) |
| **Mocked**         | `organizations.api`, `profile.api`, `supabase.repository` | HTTP behaviour, and what the backend sends to Supabase. **Not** RLS                         |
| **Real SQL / RLS** | `rls.integration.test.ts`                                 | Our actual migration files, policies, grants and triggers, run in PostgreSQL (PGlite)       |

The RLS tests are **not** Supabase: roles, `auth.users` and `auth.uid()` are a minimal shim, so
Supabase Auth, PostgREST and JWT-to-role mapping are **not** covered. They must still be confirmed
against a dedicated Supabase development project. Tests build configuration from explicit objects
(never the real `process.env`) and need no network or credentials.

## Current limitations

- **Nothing has been run against a real Supabase project.** The migrations are unapplied, the live
  JWKS/`getClaims` path and PostgREST behaviour are untested against Supabase, and the project's
  JWT signing mode is unknown.
- **No membership-management, invitation, organization-update or profile-delete endpoints.**
- **No hiring modules**, real AI provider, file upload, email, portal tokens or frontend integration.
- **No production deployment** is configured: no container image, no hosting, no TLS termination.
- **In-memory rate limiting is not production-ready.** Counters are per process, so they are
  bypassed by multiple instances or restarts. A shared store is needed before any multi-instance
  deployment. There is no per-user or per-route (for example `POST /organizations`) limit yet.
- **No audit log** of role changes or organization creation.
- The Content-Security-Policy is Helmet's default. It is finalised in a later phase.
- The health endpoint is a liveness signal only, not a readiness check (no Supabase probe).
- Dependency scanning with the organization's approved tool (Mend) has not been run for this
  package. `npm audit` is only a supplementary check.
