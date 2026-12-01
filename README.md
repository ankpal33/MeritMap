# MeritMap

MeritMap is an evidence-based hiring platform. Recruiters define positions with weighted evaluation rubrics, collect structured candidate information (from CVs and a candidate self-service portal), obtain AI-assisted evidence summaries, run structured interviews with independent scorecards, and record explicit human hiring decisions.

> **Status: front-end prototype only. Backend implementation has NOT started.**
> This repository is not production-ready. The current application stores data in the browser and uses deterministic Demo AI providers. It has no authentication, no server-side authorization and no database.

## Repository layout

One Git repository at this root, containing two independently installable applications:

```text
meritMap/
├── .nvmrc                 Node.js version used by both applications (22.21.1)
├── .gitignore             Repository-wide ignore rules
├── README.md              This file
├── meritMap_fe/           React 19 + TypeScript + Webpack 5 front end (existing)
└── meritMap_be/           Node.js + Express + TypeScript back end (not yet implemented)
    └── docs/architecture/ Architecture decision records
```

There is no root `package.json` and no shared workspace. Each application has its own dependencies and lockfile. Do not initialise a separate Git repository inside either application.

## Responsibilities

| Application | Responsibility |
|---|---|
| `meritMap_fe` | UI, client-side CV text extraction, Supabase Auth sign-in in the browser, Demo Mode, and (later) API Mode via REST. |
| `meritMap_be` | REST API, JWT verification, organization and role checks, validation, server-side scoring, AI orchestration, portal session handling, and Supabase database migrations. |

## Current implementation status

| Area | Status |
|---|---|
| Front end, phases 1 to 7.1 (positions, candidates, portal, AI evaluation, interviews, analytics, Copilot, decisions) | Implemented as a Demo Mode prototype using `localStorage` and IndexedDB |
| Demo AI providers | Implemented, deterministic, no network calls |
| Repository preparation (Phase 8A) | In progress: Git initialised, Node version pinned, documentation added |
| Backend scaffold (Phase 8B) | Not started |
| Supabase schema, Auth, RLS (Phase 8C) | Not started |
| Positions, candidates, portal, AI, interviews, decisions via API (8D to 8I) | Not started |
| Security hardening and deployment (8J) | Not started |
| Automated tests | None in the front end yet |
| Dependency vulnerability scan | Not yet run |

## Technology stack

| Layer | Technology |
|---|---|
| Front end | React 19.3.1, TypeScript 5.8.3, Webpack 5.113.0, React Router 7.18.7 |
| Back end (planned) | Node.js 22, Express, TypeScript 5.9.x, ESM with NodeNext, Zod, Pino |
| Database and Auth (planned) | Supabase PostgreSQL and Supabase Auth |
| Authorization (planned) | Organization-based multi-tenancy, enforced by PostgreSQL Row Level Security (RLS) |
| API (planned) | REST over HTTPS |
| AI | Demo providers today. A real LLM provider has not been selected. |

The front end must stay on TypeScript 5.8.3 for now. Do not upgrade it as part of backend work.

## Local development prerequisites

- Node.js **22.21.1** (see `.nvmrc`). With nvm: `nvm use`.
- npm (the version bundled with Node 22).
- Git.

Front end today:

```bash
cd meritMap_fe
npm install        # first time only
npm start          # webpack dev server on http://localhost:3000
npm run build      # production build into meritMap_fe/dist (git-ignored)
npx tsc --noEmit   # type check
```

Back end: there is nothing to install or run yet.

## How the applications will run independently

When the backend exists, each application is installed and started from its own directory.

- The front end stays a static single-page application. In Demo Mode it needs no backend at all.
- The back end will bind to `127.0.0.1` in development, never `0.0.0.0`, and will read its configuration from environment variables validated at start-up.
- The front end will reach the back end through a configured API base URL. That configuration does not exist yet.
- Either application can be developed, built and tested without the other, except when API Mode is being exercised.

## Environment variable security rules

- Real environment files (`.env`, `.env.*`) are **never committed**. Only `.env.example` templates are tracked, and they contain variable names with placeholder values only.
- Never put a real key, token, password or connection string in source code, documentation, tests, logs, issues or chat.
- The Supabase **URL** and **publishable key** may be used in the browser. The Supabase **secret / service-role key** must exist only in the back end's server environment.
- Use separate Supabase projects and separate keys for development and production. Never point local development at production.
- Production secrets belong in a managed secret store, not in files in the repository.
- Treat any key that was ever committed or pasted somewhere as compromised, and rotate it.

## Supabase architecture (planned)

- **Authentication:** the browser signs in with Supabase Auth using the publishable key. The backend never handles passwords. It verifies the access token (issuer, audience, expiry, signature) on every request.
- **Authorization:** the backend resolves the caller's organization membership and role from the database. It does not trust organization or role claims sent by the client.
- **Default database access:** a **user-scoped** Supabase client that carries the caller's JWT, so Row Level Security applies.
- **Restricted access:** a **service-role** client that bypasses RLS. It is limited to a short, reviewed allowlist of server-only operations, such as candidate portal session exchange and audit writes.
- **RLS:** every tenant table carries an organization identifier and has RLS enabled. Policies are the guarantee of tenant isolation. Middleware checks are defence in depth.
- **SECURITY DEFINER functions:** used sparingly, with a fixed `search_path`, outside exposed schemas, and with execute rights revoked from public.
- **Migrations:** `meritMap_be/supabase/migrations/`, forward-only and reviewed. They do not exist yet.

## Demo Mode versus API Mode

| | Demo Mode (today) | API Mode (planned) |
|---|---|---|
| Data location | Browser `localStorage` and IndexedDB | Supabase PostgreSQL via the REST API |
| Authentication | None. A mock user is hard-coded. | Supabase Auth |
| AI | Deterministic Demo AI providers | Demo provider or a server-side LLM provider |
| Multi-user | No | Yes, organization based |
| Seed data | Built into the front end | Never seeded in production |

Rules for the migration:

- Existing Demo Mode behaviour and data must keep working.
- Modules move to API Mode incrementally, behind a repository and adapter layer.
- Local demo data is **never** migrated to the server automatically or silently.
- The UI must make clear which mode is active.

## Candidate CV privacy decisions

- CV text extraction runs **client-side**, in the browser, in temporary memory.
- Original CV files are **not** persisted by the server, and are **not** uploaded to Supabase Storage.
- The production API persists **structured professional information and its provenance**: for example experience, education, skills, and where each value came from.
- The production API does **not** persist full extracted CV text by default.
- Do not claim physical memory erasure. Say that files are processed in temporary memory and not stored.
- Known gap: the current Demo Mode still stores full extracted text in IndexedDB and a text preview in `localStorage`, and some UI copy says files are "permanently deleted". Both are to be corrected for API Mode.

## Organization and role model

Users may belong to **multiple organizations**. A user's role is defined per organization.

| Role | Intent |
|---|---|
| Owner | Full control of the organization, including membership and billing-level settings |
| Admin | Manages members, positions and settings |
| Recruiter | Manages positions, candidates, evaluations, interviews and decisions |
| Interviewer | Sees only an allowlisted candidate and interview projection, and manages only their own scorecards |
| Viewer | Read-only access according to organization permissions |

- Interviewers are invited as organization members with authenticated accounts.
- Interviewers cannot access the complete CV, the private AI evaluation, or other interviewers' draft or submitted scorecards.
- A separate **Hiring Manager** role is deferred.
- The exact permission matrix is to be defined during Phase 8C.

## AI decision boundaries

- AI may summarise evidence and identify gaps.
- AI must **not** independently advance, reject or select a candidate.
- Scores are computed by application logic on the server, not by the model.
- Recruiter decisions are explicit, human, attributed and recorded.
- Candidate-supplied and CV-derived text is untrusted input to any model, and model output is validated against a strict schema.
- The Demo AI remains available. Selecting a real LLM provider is deferred.

## Decision records

See [`meritMap_be/docs/architecture/ADR-001-system-architecture.md`](meritMap_be/docs/architecture/ADR-001-system-architecture.md).

## Planned phases

| Phase | Scope |
|---|---|
| 8A | Repository preparation and architecture decisions |
| 8B | Express + TypeScript scaffold |
| 8C | Supabase database, organizations, authentication and RLS |
| 8D | Positions and versioned rubrics |
| 8E | Candidates and structured CV data |
| 8F | Candidate portal and secure invitations |
| 8G | AI evaluation integration |
| 8H | Interviews, scorecards and calibration |
| 8I | Recruiter decisions, Copilot and analytics |
| 8J | Testing, security hardening and deployment |
