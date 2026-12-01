# ADR-002: Role and permission matrix

|                |                                                  |
| -------------- | ------------------------------------------------ |
| **Status**     | Proposed (initial policy, pending your approval) |
| **Phase**      | 8C                                               |
| **Depends on** | ADR-001 (system architecture)                    |

This is an **initial, conservative proposal**. It is not a claim that every capability below is
implemented. Only the rows marked **Enforced in 8C** exist in code and SQL today; every other row is
the intended policy for a later phase and has **no** policy, table or endpoint yet.

## 1. Roles

Stored in lowercase in `organization_members.role`: `owner`, `admin`, `recruiter`, `interviewer`,
`viewer`. A user may belong to several organizations with a different role in each. A membership has
a `status` of `active` or `suspended`; a suspended member has **no** access (they cannot see the
organization or any of its memberships).

## 2. Proposed matrix

| Capability                  | Owner | Admin | Recruiter | Interviewer         | Viewer    |
| --------------------------- | ----- | ----- | --------- | ------------------- | --------- |
| View organization           | Yes   | Yes   | Yes       | Yes                 | Yes       |
| Manage organization settings| Yes   | Yes   | No        | No                  | No        |
| Manage memberships          | Yes   | Yes   | No        | No                  | No        |
| Manage positions            | Yes   | Yes   | Yes       | No                  | No        |
| Manage candidates           | Yes   | Yes   | Yes       | Assigned scope only | Read-only |
| Manage interviews           | Yes   | Yes   | Yes       | Assigned scope only | Read-only |
| Submit assigned scorecards  | Yes   | Yes   | Yes       | Yes                 | No        |
| View peer draft scorecards  | No    | No    | No        | No                  | No        |
| View analytics              | Yes   | Yes   | Yes       | No                  | Read-only |
| Make hiring decisions       | Yes   | Yes   | Yes       | No                  | No        |

"No" for _peer draft scorecards_ applies to **every** role, including owners. Interviewer
confidentiality is not overridable by seniority.

## 3. What 8C actually enforces

| Capability                                        | Status in 8C                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| View organization                                 | **Enforced** (RLS: active members only)                                   |
| See the member roster                             | **Enforced** (owner/admin: all rows; everyone else: own row only)         |
| Create an organization                            | **Enforced** (any authenticated user, via `create_organization`)          |
| Change a member's role / status, remove a member  | **Enforced in the database only** (RLS + guard trigger). No HTTP endpoint |
| Manage organization settings                      | Not implemented (no endpoint; clients have no UPDATE privilege)           |
| Positions, candidates, interviews, scorecards, analytics, decisions | **Not implemented**: later phases      |

Membership management is deliberately **not exposed over HTTP** in 8C (the brief asks only for the
four organization endpoints). The database rules exist so that when an endpoint is added later, it
cannot be used to escalate privilege even if the API layer has a bug.

## 4. Privilege-escalation rules (enforced in SQL)

1. **No self-enrolment.** Clients have no `INSERT` privilege on `organization_members`. The first
   owner is created atomically by `create_organization`; adding other people arrives with
   invitations (later phase).
2. **No self-modification.** A member can never update or delete **their own** membership row, so a
   user cannot raise (or lower) their own role or status.
3. **Only an owner touches owners.** Granting, revoking, suspending or removing the `owner` role
   requires the caller to be an owner. An admin therefore cannot make anyone an owner, and cannot
   demote or remove one.
4. **At least one active owner, always.** Demoting, suspending or deleting the last active owner is
   rejected (SQLSTATE `23514`), serialized by a per-organization advisory lock so two concurrent
   demotions cannot both succeed. Deleting the whole organization or the user account (cascade) is
   not blocked.
5. **Immutable identity columns.** `organization_id` and `user_id` of a membership cannot change
   (column privileges plus a trigger check).
6. **No client-supplied identity.** `create_organization(p_name, p_slug)` has no user parameter; the
   owner is `auth.uid()`. The API rejects (not ignores) unknown body fields such as `ownerId`.

## 5. Information-disclosure decisions

- **Existence is not revealed.** `GET /organizations/:id` and `/members` return an identical `404`
  for "does not exist" and "exists but you are not a member".
- **Slugs are globally unique**, so a taken slug is observable through a `409` on creation. This is
  inherent to unique, human-readable identifiers.
- **Profiles are private.** A user reads only their own profile (RLS). The member list therefore
  returns `userId`, `role`, `status` and timestamps only: **no email and no display name**.

## 6. Decisions that need your approval (unresolved)

I did not silently broaden access for any of these.

1. **Who may create organizations?** Currently _any_ authenticated user, which makes the platform
   open to self-service signup. Options: keep (SaaS style), or restrict to a platform allowlist.
2. **Should admins be able to manage admins?** Currently yes (admin may change any non-owner role,
   including other admins, but never their own). Stricter option: only owners manage admins.
3. **Should members see each other's display names?** Currently no (profiles are private). Showing
   names to roster viewers needs a deliberate, allowlisted `member directory` view.
4. **Should recruiters and viewers see the whole roster?** Currently only their own row (least
   privilege). The matrix says "Manage memberships: No" but does not say "view roster".
5. **Suspended members.** Currently invisible to themselves and everyone but managers. Confirm this
   is the intended UX (they cannot see why they lost access).
6. **Interviewer / Viewer "assigned scope" and "read-only".** These depend on tables that do not
   exist yet (candidates, interviews). They must be designed together with those tables in 8E/8H;
   no policy has been written for them.
7. **Owner transfer and organization deletion.** Not implemented. Deleting an organization cascades
   to its memberships; no client has `DELETE` on organizations. A deliberate, audited flow is needed.
8. **Audit trail.** Role changes are not logged anywhere yet. Recommended before exposing
   membership management.

## 7. Consequences

- Authorization lives in the database (RLS + triggers), so a mistake in the Express layer cannot
  expose another tenant's rows. The API additionally returns uniform `404`s.
- Every future tenant table must follow the same pattern: RLS enabled and forced, `anon` revoked,
  membership checked through `private.is_active_member` / `private.has_org_role`, and a test in
  `tests/rls.integration.test.ts`.
