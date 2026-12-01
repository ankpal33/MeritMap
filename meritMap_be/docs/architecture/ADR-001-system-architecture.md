# ADR-001: System Architecture for Backend, Authentication, Database and AI

|                |                                                                          |
| -------------- | ------------------------------------------------------------------------ |
| **Status**     | Accepted (decisions 1 to 13). Deferred items are listed in section 3.    |
| **Phase**      | 8A: Repository preparation                                               |
| **Scope**      | Backend, authentication, database, multi-tenancy, privacy, AI boundaries |
| **Supersedes** | None                                                                     |

> Backend implementation has not started. This record describes the approved direction, not existing code. Nothing here should be read as a claim that the system is production-ready or that a control is already in place.

## 1. Context

The MeritMap front end (React 19, TypeScript 5.8.3, Webpack 5) was built in phases 1 to 7.1 as a Demo Mode prototype. Its services are synchronous singletons that persist to `localStorage` and IndexedDB. It has no authentication, no roles, no server-side authorization, and uses deterministic Demo AI providers.

The product handles candidate personal data and hiring decisions. It therefore needs authenticated multi-user access, tenant isolation that does not depend on application code being correct, enforced privacy rules for CV data, and clear limits on what AI may do.

## 2. Decisions

### 2.1 Backend: Express + TypeScript

- The backend is a Node.js application using Express and TypeScript, located in `meritMap_be/`.
- Node.js **22.21.1**, pinned in the root `.nvmrc`.
- Modules use **ESM with `NodeNext`** module resolution.
- Backend TypeScript is **5.9.x**. The front end stays on **5.8.3** and is not upgraded as part of backend work.
- The backend is a separate, independently installable package. There is no root `package.json` or shared workspace.
- Requests are validated server-side with an allowlist approach. Errors are handled centrally and return generic messages to clients. Detailed errors are logged server-side only.

### 2.2 Database and authentication: Supabase

- **Supabase PostgreSQL** is the system of record.
- **Supabase Auth** provides identity.
- Separate Supabase projects are used for development and production. Keys are never shared between environments.

### 2.3 Browser authentication, backend verification

- Users sign in **directly in the browser** with Supabase Auth, using the **publishable key**.
- The backend never receives passwords. It **verifies the JWT** on every authenticated request (signature, issuer, audience, expiry, allowed algorithms).
- The backend does not trust organization or role information supplied by the client. It resolves membership and role from the database.
- The publishable key and Supabase URL may be present in the browser. The secret / service-role key must never be.

### 2.4 Multi-organization membership

- A user may belong to **multiple organizations**.
- Role is a property of the **membership**, not of the user.
- Every request that touches tenant data identifies the target organization explicitly, and the backend verifies that the caller is a member with sufficient role.

### 2.5 Roles

Initial roles: **Owner, Admin, Recruiter, Interviewer, Viewer**.

| Role        | Intent                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------- |
| Owner       | Full control of the organization, including membership                                          |
| Admin       | Manages members, positions and settings                                                         |
| Recruiter   | Manages positions, candidates, evaluations, interviews and decisions                            |
| Interviewer | Sees only an allowlisted candidate and interview projection. Manages only their own scorecards. |
| Viewer      | Read-only, according to organization permissions                                                |

- **Interviewers are invited as organization members with authenticated accounts.** The current front end embeds interviewer name and email in each interview. That is a Demo Mode shortcut and does not carry over.
- The detailed permission matrix is defined in Phase 8C and recorded as an addendum to this ADR.
- A separate **Hiring Manager** role is deferred (section 3).

### 2.6 Data access: user-scoped client by default, restricted service-role client

- The default database client is a **user-scoped Supabase client** built from the publishable key and the caller's JWT. **Row Level Security applies** to everything it does.
- A **service-role client** bypasses RLS. It is restricted to a short, reviewed allowlist of server-only operations, such as candidate portal session exchange, audit writes and administrative jobs.
- The two clients are created by separate factories. Use of the service-role client outside the allowlisted modules is a review-blocking defect.
- The service-role key exists only in the backend's server environment. It is never logged, returned, or shipped to the browser.

### 2.7 Database-enforced RLS

- Every tenant table carries an organization identifier.
- RLS is enabled on every tenant table, in the same migration that creates the table.
- Policies are written per operation (select, insert, update, delete).
- A table with no policy denies access.
- Middleware authorization checks are **defence in depth**. RLS is the guarantee of tenant isolation.
- `SECURITY DEFINER` functions are used sparingly, with an explicit fixed `search_path`, schema-qualified references, execute rights revoked from public, and placement outside exposed schemas. Each is reviewed individually.
- RLS is tested directly in SQL with multiple organizations and roles, including negative tests.
- Migrations live in **`meritMap_be/supabase/migrations/`**. They are forward-only and are not edited after being applied. Migrations that depend on each other ship together.

### 2.8 Repository and adapter architecture in the front end

- The front end gains a **repository interface per module**, with two implementations: a **local adapter** wrapping the existing services (Demo Mode) and an **API adapter** (API Mode).
- Interfaces are asynchronous from the start.
- Modules migrate **incrementally**, following the dependency order: positions, candidates, invitations and submissions, evaluations, interviews, decisions, then analytics and Copilot.
- Mixing modes is only permitted where it cannot produce references to records that do not exist on the other side (for example, a local candidate pointing at a server position).
- The existing services are not rewritten or removed.

### 2.9 Demo Mode preservation

- Demo Mode continues to work with its existing data and its existing storage keys.
- Local demo data is **never migrated to the server automatically or silently**. Any future import is an explicit, user-triggered, previewed action that creates new server records.
- Demo seed data is never applied in production.
- The UI makes the active mode visible.

### 2.10 Structured CV information only

- CV text extraction runs **client-side**, in temporary browser memory.
- The production API persists **structured professional information and provenance** (what was extracted or entered, where it came from, and its review status).
- The production API does **not** persist the **original CV binary**, does **not** upload it to Supabase Storage, and does **not** persist **full extracted CV text** by default.
- The database schema will have no column for full CV text or file content.
- Documentation and UI copy must **not claim physical memory erasure**. They may say a file is processed in temporary memory and not stored.
- Short evidence quotations and original-value snippets used for provenance are length-limited and treated as sensitive.
- If a future decision moves extraction to the server, that requires a new ADR.

_Known divergence:_ Demo Mode currently stores full extracted text in IndexedDB and a text preview in `localStorage`, and some UI copy says CV files are "permanently deleted". API Mode must not behave this way, and the copy must be corrected when API Mode is built.

### 2.11 Secure candidate portal invitation exchange

- Invitation tokens are generated with a cryptographically secure random source and are **never derived from candidate or invitation identifiers**. The current demo uses predictable identifiers, which is not acceptable for production.
- Only a **hash** of the token is stored. The plaintext is shown once, when the link is created.
- The token is **exchanged for a short-lived secure portal session**. After exchange, the portal uses the session, not the invitation token.
- **Expiry and revocation are enforced server-side** on every portal request. A resend invalidates the previous token.
- A portal session grants access only to that invitation's own submission, and never to other candidates, evaluations or recruiter data.
- Unknown, expired and revoked tokens produce the same generic response, and exchange endpoints are rate limited.
- Front-end route guards are a usability feature only, never a security control.
- The exact session mechanism, lifetime and cookie arrangement are finalised in Phase 8F, and depend on the production domain decision in section 3.

### 2.12 Immutable, versioned rubrics

- A rubric is stored as **immutable, versioned snapshots**. Editing a position's criteria creates a new version rather than modifying an existing one.
- Evaluations and interviews reference the specific rubric version they used.
- Whether an evaluation is outdated is determined by comparing rubric versions, not by comparing weights on the client.
- Rubric versioning exists from the first positions migration.

### 2.13 Server-side scoring and human-only decisions

- AI may **summarise evidence and identify gaps**.
- AI must **not** independently advance, reject or select a candidate, and has no write path to candidate status or decisions.
- **Scores are computed by application logic on the server**, from validated ratings and rubric weights. A model's own numeric score is never trusted or stored as the score.
- Model output is validated against a strict schema, and unexpected fields are rejected.
- CV text and candidate-supplied answers are untrusted input and are never allowed to trigger actions.
- **Recruiter decisions are explicit, human, attributed to the authenticated user, and recorded** as immutable entries. Corrections are new entries.
- Evidence-gap and readiness calculations must not use invented defaults. The current Demo Mode fallbacks that substitute a fixed coverage and score when no evaluation exists must not be carried into the server.
- AI output is labelled with provider, model and version, and Demo AI output is labelled as demo.

### 2.14 Demo AI remains available

- The deterministic Demo AI provider remains available.
- Real LLM selection is deferred (section 3). The server-side provider interface must allow it to be added without changes to callers.

### 2.15 Interviewer visibility

- Interviewers see only an **allowlisted candidate and interview projection**.
- They cannot access the complete CV or structured profile, the private AI evaluation, contact details beyond what the projection allows, or recruiter decisions.
- They cannot read other interviewers' draft or submitted scorecards. This is enforced in the database, not only in the API.
- Recruiters and Admins have broader access according to organization permissions.

## 3. Deferred decisions

| Decision                                     | Notes                                                                                                                                                               |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **LLM provider**                             | Not selected. Needs a data-processing and retention assessment because candidate data is involved. Prompts must be minimised.                                       |
| **Email delivery provider**                  | Needed for portal and member invitations. Needs sender domain and template decisions. Nothing is sent today.                                                        |
| **Hosting provider and region**              | Not selected. The region affects data residency for candidate personal data.                                                                                        |
| **Retention and deletion periods**           | Needed for candidates, evaluations, scorecards, audit logs and portal sessions, including erasure and export. Must be decided before real candidate data is stored. |
| **Production domain and cookie arrangement** | Determines whether the front end and API are same-site, how portal sessions are carried, and the CORS and CSRF design.                                              |
| **Distinct Hiring Manager role**             | Deferred. Revisit once real usage shows whether the existing five roles are sufficient.                                                                             |

## 4. Consequences

**Positive**

- Tenant isolation does not depend on every route being written correctly.
- Interviewer privacy and scorecard independence are database guarantees.
- Candidate CV data minimisation is a schema property, not a convention.
- Demo Mode remains available for demonstrations and development without a backend.
- Modules can migrate one at a time.

**Costs and risks**

- The front end services are synchronous and imported widely (for example, the positions service is imported by 32 files). Moving to asynchronous repositories touches many pages and the front end has no automated tests.
- RLS mistakes are silent, so a negative-test suite is mandatory.
- Misuse of the service-role client bypasses all tenant isolation, so it needs a strict allowlist and review.
- Duplicated status vocabularies in the front end (decision status, gap type, position status) need normalising before they become database enums.
- Mixed Demo and API modules can create dangling references unless guarded.
- Client-side CV extraction means the server cannot independently verify that structured data came from a document. Provenance records what the client asserted.

## 5. Out of scope for this ADR

- Database schemas, migrations and policies (Phase 8C onward).
- API contracts.
- Real LLM integration.
- Deployment topology.
- The detailed permission matrix.

## 6. Follow-up records expected

- ADR-002: role and permission matrix (Phase 8C).
- ADR-003: candidate portal session design (Phase 8F).
- ADR-004: LLM provider and data processing (Phase 8G).
- A hosting and data-retention record, once those decisions are made.
