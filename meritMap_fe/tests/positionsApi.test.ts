import { describe, expect, it, vi } from 'vitest';
import {
  createPositionsApi,
  type CreatePositionInput,
  type PositionCriteriaInput,
  type UpdatePositionPatch,
} from '../src/services/api/positionsApi';
import { ApiError } from '../src/services/api/apiErrors';

const ORG_ID = '11111111-1111-4111-8111-111111111111';
const POS_ID = '22222222-2222-4222-8222-222222222222';
const CRIT_ID = '33333333-3333-4333-8333-333333333333';
const USER_ID = '44444444-4444-4444-8444-444444444444';

const rawPosition = {
  id: POS_ID,
  organizationId: ORG_ID,
  title: 'Senior Engineer',
  department: 'Engineering',
  employmentType: 'Full-time',
  workplaceType: 'Hybrid',
  location: 'San Francisco, CA',
  minYearsExperience: 3,
  maxYearsExperience: 8,
  vacancies: 2,
  hiringManagerName: 'Alex Rivera',
  description: 'Build distributed systems.',
  summary: 'Backend role.',
  responsibilities: ['Write clean code', 'Design APIs'],
  qualifications: ['5+ yrs TS', 'SQL'],
  preferredQualifications: ['Distributed systems'],
  requiredSkills: ['TypeScript', 'Node.js'],
  preferredSkills: ['PostgreSQL'],
  status: 'draft',
  previousStatus: null,
  version: 1,
  createdAt: '2026-03-01T00:00:00Z',
  updatedAt: '2026-03-01T00:00:00Z',
  archivedAt: null,
  createdBy: USER_ID,
};

const rawCriterion = {
  id: CRIT_ID,
  positionId: POS_ID,
  organizationId: ORG_ID,
  name: 'System Design',
  description: 'Scalable architecture',
  weight: 50,
  category: 'technical',
  evaluationGuide: 'Whiteboarding session',
  createdAt: '2026-03-01T00:00:00Z',
};

describe('positionsApi: unit & contract tests', () => {
  it('list() returns parsed positions for valid organizationId', async () => {
    const get = vi.fn().mockResolvedValue([rawPosition]);
    const api = createPositionsApi({
      get,
      post: vi.fn(),
      patch: vi.fn(),
      put: vi.fn(),
    });

    const result = await api.list(ORG_ID);
    expect(get).toHaveBeenCalledWith(`/organizations/${ORG_ID}/positions`);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Senior Engineer');
    expect(result[0].minYearsExperience).toBe(3);
    expect(result[0].maxYearsExperience).toBe(8);
  });

  it('list() rejects malformed organizationId with invalidRequestError', async () => {
    const get = vi.fn();
    const api = createPositionsApi({
      get,
      post: vi.fn(),
      patch: vi.fn(),
      put: vi.fn(),
    });

    await expect(api.list('not-a-uuid')).rejects.toThrow();
    expect(get).not.toHaveBeenCalled();
  });

  it('create() sends correct payload and parses response', async () => {
    const post = vi.fn().mockResolvedValue(rawPosition);
    const api = createPositionsApi({
      get: vi.fn(),
      post,
      patch: vi.fn(),
      put: vi.fn(),
    });

    const input: CreatePositionInput = {
      title: 'Senior Engineer',
      department: 'Engineering',
      minYearsExperience: 3,
      maxYearsExperience: 8,
    };

    const result = await api.create(ORG_ID, input);
    expect(post).toHaveBeenCalledWith(`/organizations/${ORG_ID}/positions`, input);
    expect(result.id).toBe(POS_ID);
    expect(result.status).toBe('draft');
  });

  it('getById() returns position with criteria', async () => {
    const get = vi.fn().mockResolvedValue({
      ...rawPosition,
      criteria: [rawCriterion],
    });
    const api = createPositionsApi({
      get,
      post: vi.fn(),
      patch: vi.fn(),
      put: vi.fn(),
    });

    const result = await api.getById(ORG_ID, POS_ID);
    expect(get).toHaveBeenCalledWith(`/organizations/${ORG_ID}/positions/${POS_ID}`);
    expect(result.id).toBe(POS_ID);
    expect(result.criteria).toHaveLength(1);
    expect(result.criteria[0].name).toBe('System Design');
    expect(result.criteria[0].weight).toBe(50);
  });

  it('update() sends expectedVersion and patch, returning updated position', async () => {
    const patch = vi.fn().mockResolvedValue({
      ...rawPosition,
      version: 2,
      status: 'open',
    });
    const api = createPositionsApi({
      get: vi.fn(),
      post: vi.fn(),
      patch,
      put: vi.fn(),
    });

    const updatePatch: UpdatePositionPatch = { status: 'open' };
    const result = await api.update(ORG_ID, POS_ID, 1, updatePatch);
    expect(patch).toHaveBeenCalledWith(`/organizations/${ORG_ID}/positions/${POS_ID}`, {
      expectedVersion: 1,
      patch: updatePatch,
    });
    expect(result.version).toBe(2);
    expect(result.status).toBe('open');
  });

  it('replaceCriteria() sends criteria array and returns position with criteria', async () => {
    const put = vi.fn().mockResolvedValue({
      ...rawPosition,
      version: 2,
      criteria: [rawCriterion],
    });
    const api = createPositionsApi({
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      put,
    });

    const criteriaInput: PositionCriteriaInput[] = [
      { name: 'System Design', weight: 50, category: 'technical' },
    ];
    const result = await api.replaceCriteria(ORG_ID, POS_ID, 1, criteriaInput);
    expect(put).toHaveBeenCalledWith(`/organizations/${ORG_ID}/positions/${POS_ID}/criteria`, {
      expectedVersion: 1,
      criteria: criteriaInput,
    });
    expect(result.criteria).toHaveLength(1);
    expect(result.version).toBe(2);
  });

  it('handles 409 conflict appropriately', async () => {
    const patch = vi.fn().mockRejectedValue(new ApiError({ status: 409, code: 'CONFLICT' }));
    const api = createPositionsApi({
      get: vi.fn(),
      post: vi.fn(),
      patch,
      put: vi.fn(),
    });

    await expect(api.update(ORG_ID, POS_ID, 1, { title: 'New' })).rejects.toMatchObject({
      status: 409,
    });
  });
});
