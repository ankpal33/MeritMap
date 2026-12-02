import type { AuthContext } from '../../src/modules/auth/auth.types.js';
import { AppError } from '../../src/utils/AppError.js';
import type { OrganizationRepository } from '../../src/modules/organizations/organization.repository.js';
import type { PositionRepository } from '../../src/modules/positions/position.repository.js';
import type {
  Position,
  PositionCriteria,
  PositionWithCriteria,
} from '../../src/modules/positions/position.types.js';
import type {
  Organization,
  OrganizationMember,
  OrganizationRole,
} from '../../src/modules/organizations/organization.types.js';
import type { ProfileRepository } from '../../src/modules/profiles/profile.repository.js';
import type { Profile } from '../../src/modules/profiles/profile.types.js';
import type { TokenVerifier } from '../../src/modules/auth/tokenVerifier.js';
import { TokenVerificationError } from '../../src/modules/auth/tokenVerifier.js';

/**
 * MOCKED collaborators. They emulate the visibility rules the DATABASE enforces so the HTTP layer
 * can be tested in isolation. They prove API behaviour only, NOT RLS: RLS is tested separately
 * against real SQL in rls.integration.test.ts.
 */

/** Tokens of the form `token-for:<userId>` verify as that user; everything else is rejected. */
export function fakeVerifier(): TokenVerifier {
  return {
    verify(accessToken) {
      const userId = accessToken.startsWith('token-for-')
        ? accessToken.slice('token-for-'.length)
        : undefined;
      if (userId === undefined) {
        return Promise.reject(new TokenVerificationError('invalid'));
      }
      return Promise.resolve({
        userId,
        email: `${userId.slice(0, 4)}@example.test`,
        sessionId: undefined,
        expiresAt: Math.floor(Date.now() / 1000) + 3600,
      });
    },
  };
}

export const tokenFor = (userId: string): string => `token-for-${userId}`;

interface OrgRecord extends Organization {
  readonly members: {
    id: string;
    userId: string;
    role: OrganizationRole;
    status: 'active' | 'suspended';
  }[];
}

let counter = 0;
const uuid = (): string => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;

export interface FakeOrganizations extends OrganizationRepository {
  readonly records: OrgRecord[];
  /** Calls received, with the verified user id each acted as. */
  readonly calls: { method: string; userId: string }[];
  failNextCreate?: AppError;
}

export function fakeOrganizationRepository(): FakeOrganizations {
  const records: OrgRecord[] = [];
  const calls: { method: string; userId: string }[] = [];
  const visibleTo = (userId: string) =>
    records.filter((r) => r.members.some((m) => m.userId === userId && m.status === 'active'));
  const strip = (record: OrgRecord): Organization => ({
    id: record.id,
    name: record.name,
    slug: record.slug,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  });

  const repo: FakeOrganizations = {
    records,
    calls,
    listVisible(auth) {
      calls.push({ method: 'listVisible', userId: auth.userId });
      return Promise.resolve(visibleTo(auth.userId).map(strip));
    },
    listOwnRoles(auth) {
      calls.push({ method: 'listOwnRoles', userId: auth.userId });
      const map = new Map<string, OrganizationRole>();
      for (const record of visibleTo(auth.userId)) {
        const mine = record.members.find((m) => m.userId === auth.userId);
        if (mine) map.set(record.id, mine.role);
      }
      return Promise.resolve(map);
    },
    findVisible(auth, organizationId) {
      calls.push({ method: 'findVisible', userId: auth.userId });
      const found = visibleTo(auth.userId).find((r) => r.id === organizationId);
      return Promise.resolve(found ? strip(found) : null);
    },
    findOwnRole(auth, organizationId) {
      calls.push({ method: 'findOwnRole', userId: auth.userId });
      const mine = visibleTo(auth.userId)
        .find((r) => r.id === organizationId)
        ?.members.find((m) => m.userId === auth.userId);
      return Promise.resolve(mine?.role ?? null);
    },
    create(auth, input) {
      calls.push({ method: 'create', userId: auth.userId });
      if (repo.failNextCreate) {
        const error = repo.failNextCreate;
        delete repo.failNextCreate;
        return Promise.reject(error);
      }
      if (records.some((r) => r.slug === input.slug)) {
        return Promise.reject(
          new AppError({ status: 409, code: 'CONFLICT', message: 'The resource already exists.' }),
        );
      }
      const now = new Date().toISOString();
      const record: OrgRecord = {
        id: uuid(),
        name: input.name,
        slug: input.slug,
        createdAt: now,
        updatedAt: now,
        // The fake, like the database function, derives the owner from the verified caller.
        members: [{ id: uuid(), userId: auth.userId, role: 'owner', status: 'active' }],
      };
      records.push(record);
      return Promise.resolve(strip(record));
    },
    listMembers(auth, organizationId) {
      calls.push({ method: 'listMembers', userId: auth.userId });
      const record = visibleTo(auth.userId).find((r) => r.id === organizationId);
      if (!record) return Promise.resolve([]);
      const myRole = record.members.find((m) => m.userId === auth.userId)?.role;
      const manager = myRole === 'owner' || myRole === 'admin';
      const visible = manager
        ? record.members
        : record.members.filter((m) => m.userId === auth.userId);
      return Promise.resolve(
        visible.map<OrganizationMember>((m) => ({
          id: m.id,
          userId: m.userId,
          role: m.role,
          status: m.status,
          createdAt: record.createdAt,
        })),
      );
    },
  };
  return repo;
}

export function seedOrganization(
  repo: FakeOrganizations,
  slug: string,
  members: readonly { userId: string; role: OrganizationRole; status?: 'active' | 'suspended' }[],
): string {
  const now = new Date().toISOString();
  const id = uuid();
  repo.records.push({
    id,
    name: slug.toUpperCase(),
    slug,
    createdAt: now,
    updatedAt: now,
    members: members.map((m) => ({
      id: uuid(),
      userId: m.userId,
      role: m.role,
      status: m.status ?? 'active',
    })),
  });
  return id;
}

export interface FakeProfiles extends ProfileRepository {
  readonly rows: Map<string, { fullName: string | null; avatarUrl: string | null }>;
  readonly calls: { method: string; userId: string }[];
}

export function fakeProfileRepository(seed: readonly string[] = []): FakeProfiles {
  const rows = new Map<string, { fullName: string | null; avatarUrl: string | null }>();
  for (const id of seed) rows.set(id, { fullName: null, avatarUrl: null });
  const calls: { method: string; userId: string }[] = [];
  const toProfile = (auth: AuthContext): Profile | null => {
    const row = rows.get(auth.userId);
    return row
      ? { id: auth.userId, email: auth.email, ...row, createdAt: 't', updatedAt: 't' }
      : null;
  };
  return {
    rows,
    calls,
    find(auth) {
      calls.push({ method: 'find', userId: auth.userId });
      return Promise.resolve(toProfile(auth));
    },
    ensure(auth) {
      calls.push({ method: 'ensure', userId: auth.userId });
      if (!rows.has(auth.userId)) rows.set(auth.userId, { fullName: null, avatarUrl: null });
      return Promise.resolve();
    },
    update(auth, patch) {
      calls.push({ method: 'update', userId: auth.userId });
      const row = rows.get(auth.userId);
      if (!row) return Promise.resolve(null);
      if (patch.fullName !== undefined) row.fullName = patch.fullName;
      if (patch.avatarUrl !== undefined) row.avatarUrl = patch.avatarUrl;
      return Promise.resolve(toProfile(auth));
    },
  };
}

export interface FakePositions extends PositionRepository {
  readonly positions: Position[];
  readonly criteria: PositionCriteria[];
  readonly calls: { method: string; userId: string }[];
  failNextUpdate?: AppError;
  failNextReplaceCriteria?: AppError;
}

export function fakePositionRepository(): FakePositions {
  const positions: Position[] = [];
  const criteria: PositionCriteria[] = [];
  const calls: { method: string; userId: string }[] = [];

  const repo: FakePositions = {
    positions,
    criteria,
    calls,
    listByOrganization(auth, organizationId) {
      calls.push({ method: 'listByOrganization', userId: auth.userId });
      return Promise.resolve(
        positions.filter((p) => p.organizationId === organizationId),
      );
    },
    findById(auth, organizationId, positionId) {
      calls.push({ method: 'findById', userId: auth.userId });
      const pos = positions.find(
        (p) => p.id === positionId && p.organizationId === organizationId,
      );
      if (!pos) return Promise.resolve(null);
      const crit = criteria.filter((c) => c.positionId === positionId);
      return Promise.resolve({ ...pos, criteria: crit });
    },
    create(auth, organizationId, input) {
      calls.push({ method: 'create', userId: auth.userId });
      const now = new Date().toISOString();
      const newPos: Position = {
        id: uuid(),
        organizationId,
        title: input.title,
        department: input.department,
        employmentType: input.employmentType ?? 'Full-time',
        workplaceType: input.workplaceType ?? 'Hybrid',
        location: input.location ?? 'Remote',
        minYearsExperience: input.minYearsExperience ?? 0,
        maxYearsExperience: input.maxYearsExperience ?? 60,
        vacancies: input.vacancies ?? 1,
        hiringManagerName: input.hiringManagerName ?? null,
        description: input.description ?? null,
        summary: input.summary ?? null,
        responsibilities: input.responsibilities ?? [],
        qualifications: input.qualifications ?? [],
        preferredQualifications: input.preferredQualifications ?? [],
        requiredSkills: input.requiredSkills ?? [],
        preferredSkills: input.preferredSkills ?? [],
        status: 'draft',
        previousStatus: null,
        version: 1,
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
        createdBy: auth.userId,
      };
      positions.push(newPos);
      return Promise.resolve(newPos);
    },
    update(auth, organizationId, positionId, expectedVersion, patch) {
      calls.push({ method: 'update', userId: auth.userId });
      if (repo.failNextUpdate) {
        const error = repo.failNextUpdate;
        delete repo.failNextUpdate;
        return Promise.reject(error);
      }
      const pos = positions.find(
        (p) => p.id === positionId && p.organizationId === organizationId,
      );
      if (!pos) {
        return Promise.reject(
          new AppError({ status: 404, code: 'NOT_FOUND', message: 'The requested resource was not found.' }),
        );
      }
      if (pos.version !== expectedVersion) {
        return Promise.reject(
          new AppError({ status: 409, code: 'CONFLICT', message: 'Resource has been modified by another user.' }),
        );
      }
      if (patch.title !== undefined) pos.title = patch.title;
      if (patch.department !== undefined) pos.department = patch.department;
      if (patch.employmentType !== undefined) pos.employmentType = patch.employmentType;
      if (patch.workplaceType !== undefined) pos.workplaceType = patch.workplaceType;
      if (patch.location !== undefined) pos.location = patch.location;
      if (patch.minYearsExperience !== undefined) pos.minYearsExperience = patch.minYearsExperience;
      if (patch.maxYearsExperience !== undefined) pos.maxYearsExperience = patch.maxYearsExperience;
      if (patch.vacancies !== undefined) pos.vacancies = patch.vacancies;
      if (patch.hiringManagerName !== undefined) pos.hiringManagerName = patch.hiringManagerName;
      if (patch.description !== undefined) pos.description = patch.description;
      if (patch.summary !== undefined) pos.summary = patch.summary;
      if (patch.responsibilities !== undefined) pos.responsibilities = patch.responsibilities;
      if (patch.qualifications !== undefined) pos.qualifications = patch.qualifications;
      if (patch.preferredQualifications !== undefined) pos.preferredQualifications = patch.preferredQualifications;
      if (patch.requiredSkills !== undefined) pos.requiredSkills = patch.requiredSkills;
      if (patch.preferredSkills !== undefined) pos.preferredSkills = patch.preferredSkills;
      if (patch.status !== undefined) pos.status = patch.status;
      pos.version += 1;
      pos.updatedAt = new Date().toISOString();
      return Promise.resolve(pos);
    },
    replaceCriteria(auth, organizationId, positionId, expectedVersion, newCriteria) {
      calls.push({ method: 'replaceCriteria', userId: auth.userId });
      if (repo.failNextReplaceCriteria) {
        const error = repo.failNextReplaceCriteria;
        delete repo.failNextReplaceCriteria;
        return Promise.reject(error);
      }
      const pos = positions.find(
        (p) => p.id === positionId && p.organizationId === organizationId,
      );
      if (!pos) {
        return Promise.reject(
          new AppError({ status: 404, code: 'NOT_FOUND', message: 'The requested resource was not found.' }),
        );
      }
      if (pos.version !== expectedVersion) {
        return Promise.reject(
          new AppError({ status: 409, code: 'CONFLICT', message: 'Resource has been modified by another user.' }),
        );
      }
      // Remove old
      for (let i = criteria.length - 1; i >= 0; i--) {
        if (criteria[i]?.positionId === positionId) {
          criteria.splice(i, 1);
        }
      }
      const now = new Date().toISOString();
      for (const item of newCriteria) {
        criteria.push({
          id: uuid(),
          positionId,
          organizationId,
          name: item.name,
          description: item.description ?? null,
          weight: item.weight,
          category: item.category ?? 'technical',
          evaluationGuide: item.evaluationGuide ?? null,
          createdAt: now,
        });
      }
      pos.version += 1;
      pos.updatedAt = now;
      return Promise.resolve(pos);
    },
  };
  return repo;
}

export function seedPosition(
  repo: FakePositions,
  organizationId: string,
  overrides: Partial<Position> = {},
): PositionWithCriteria {
  const now = new Date().toISOString();
  const id = overrides.id ?? uuid();
  const position: Position = {
    id,
    organizationId,
    title: overrides.title ?? 'Senior Engineer',
    department: overrides.department ?? 'Engineering',
    employmentType: overrides.employmentType ?? 'Full-time',
    workplaceType: overrides.workplaceType ?? 'Hybrid',
    location: overrides.location ?? 'Remote',
    minYearsExperience: overrides.minYearsExperience ?? 5,
    maxYearsExperience: overrides.maxYearsExperience ?? 10,
    vacancies: overrides.vacancies ?? 1,
    hiringManagerName: overrides.hiringManagerName ?? 'Elena Rostova',
    description: overrides.description ?? 'Lead infrastructure initiatives',
    summary: overrides.summary ?? 'Technical lead role',
    responsibilities: overrides.responsibilities ?? ['Design fault-tolerant systems'],
    qualifications: overrides.qualifications ?? ['5+ years Go/Rust'],
    preferredQualifications: overrides.preferredQualifications ?? ['Open source maintainer'],
    requiredSkills: overrides.requiredSkills ?? ['Go', 'Kubernetes'],
    preferredSkills: overrides.preferredSkills ?? ['Rust', 'eBPF'],
    status: overrides.status ?? 'draft',
    previousStatus: overrides.previousStatus ?? null,
    version: overrides.version ?? 1,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    archivedAt: overrides.archivedAt ?? null,
    createdBy: overrides.createdBy ?? '00000000-0000-4000-8000-000000000001',
  };
  repo.positions.push(position);
  return { ...position, criteria: [] };
}
