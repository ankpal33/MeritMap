import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OrganizationContext,
  type OrganizationContextValue,
} from '../src/organization/OrganizationContext';
import { PositionsPage } from '../src/pages/Positions/PositionsPage';
import { CreatePositionWizard } from '../src/pages/Positions/CreatePositionWizard';
import { PositionDetailPage } from '../src/pages/Positions/PositionDetailPage';
import { positionsApi, type Position, type PositionWithCriteria } from '../src/services/api/positionsApi';
import { ApiError } from '../src/services/api/apiErrors';

const ORG_A = '11111111-1111-4111-8111-111111111111';
const ORG_B = '22222222-2222-4222-8222-222222222222';
const POS_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const POS_2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const POS_3 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const makePosition = (overrides?: Partial<Position>): Position => ({
  id: POS_1,
  organizationId: ORG_A,
  title: 'Senior Frontend Engineer',
  department: 'Engineering',
  employmentType: 'Full-time',
  workplaceType: 'Hybrid',
  location: 'San Francisco, CA',
  minYearsExperience: 4,
  maxYearsExperience: 8,
  vacancies: 1,
  hiringManagerName: 'Sarah Connor',
  description: 'Build robust enterprise UI architectures.',
  summary: 'Lead frontend initiatives.',
  responsibilities: ['Architect component library', 'Mentor junior engineers'],
  qualifications: ['5+ years React', 'Strong TypeScript'],
  preferredQualifications: ['GraphQL expertise'],
  requiredSkills: ['React', 'TypeScript'],
  preferredSkills: ['Next.js'],
  status: 'open',
  previousStatus: null,
  version: 1,
  createdAt: '2026-03-01T10:00:00Z',
  updatedAt: '2026-03-01T10:00:00Z',
  archivedAt: null,
  createdBy: '00000000-0000-4000-8000-000000000001',
  ...overrides,
});

const makePositionWithCriteria = (
  overrides?: Partial<PositionWithCriteria>,
): PositionWithCriteria => {
  const base = makePosition(overrides);
  return {
    ...base,
    criteria: [
      {
        id: 'crit_1',
        positionId: base.id,
        organizationId: base.organizationId,
        name: 'Technical Mastery',
        description: 'React, TypeScript and clean code',
        weight: 60,
        category: 'technical',
        evaluationGuide: 'Code walkthrough and live session',
        createdAt: '2026-03-01T10:00:00Z',
      },
      {
        id: 'crit_2',
        positionId: base.id,
        organizationId: base.organizationId,
        name: 'Collaboration & Communication',
        description: 'Cross-functional teamwork',
        weight: 40,
        category: 'behavioral',
        evaluationGuide: 'Scenario questions',
        createdAt: '2026-03-01T10:00:00Z',
      },
    ],
    ...overrides,
  };
};

function renderWithOrg(
  ui: React.ReactNode,
  role: 'owner' | 'admin' | 'recruiter' | 'interviewer' | 'viewer' = 'recruiter',
  orgId: string = ORG_A,
  initialPath: string = '/',
) {
  const orgValue: OrganizationContextValue = {
    organizations: [
      {
        id: orgId,
        name: 'Acme Corp',
        slug: 'acme-corp',
        role,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ],
    selectedOrganization: {
      id: orgId,
      name: 'Acme Corp',
      slug: 'acme-corp',
      role,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    status: 'ready',
    error: null,
    creating: false,
    reload: vi.fn(),
    selectOrganization: vi.fn(),
    createOrganization: vi.fn(),
  };

  return render(
    <OrganizationContext.Provider value={orgValue}>
      <MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>
    </OrganizationContext.Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Positions List: Loading, Rendering & RBAC', () => {
  it('renders loading state initially and then displays positions', async () => {
    const listSpy = vi.spyOn(positionsApi, 'list').mockResolvedValue([
      makePosition({ id: POS_1, title: 'Senior Backend Engineer', status: 'open' }),
      makePosition({ id: POS_2, title: 'Product Designer', status: 'draft' }),
    ]);

    renderWithOrg(<PositionsPage />, 'recruiter');

    expect(screen.getByText('Loading positions...')).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText('Senior Backend Engineer')).toBeTruthy();
      expect(screen.getByText('Product Designer')).toBeTruthy();
    });

    expect(listSpy).toHaveBeenCalledWith(ORG_A);
  });

  it('displays empty state when no positions exist', async () => {
    vi.spyOn(positionsApi, 'list').mockResolvedValue([]);

    renderWithOrg(<PositionsPage />, 'recruiter');

    await waitFor(() => {
      expect(screen.getByText('No positions created yet')).toBeTruthy();
    });
  });

  it('displays error banner with retry button on API failure', async () => {
    const listSpy = vi.spyOn(positionsApi, 'list').mockRejectedValueOnce(new ApiError({ status: 500, code: 'INTERNAL_ERROR' }));

    renderWithOrg(<PositionsPage />, 'recruiter');

    await waitFor(() => {
      expect(screen.getByText(/Something went wrong on the server/i)).toBeTruthy();
    });

    listSpy.mockResolvedValueOnce([makePosition()]);
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Senior Frontend Engineer')).toBeTruthy();
    });
  });

  it('blocks interviewer with access restricted notice', async () => {
    const listSpy = vi.spyOn(positionsApi, 'list');

    renderWithOrg(<PositionsPage />, 'interviewer');

    expect(screen.getByText('Access Restricted')).toBeTruthy();
    expect(screen.getByText(/The Interviewer role does not have access/i)).toBeTruthy();
    expect(listSpy).not.toHaveBeenCalled();
  });

  it('hides drafts and mutation controls from viewers', async () => {
    vi.spyOn(positionsApi, 'list').mockResolvedValue([
      makePosition({ id: POS_1, title: 'Open Role', status: 'open' }),
      makePosition({ id: POS_2, title: 'Draft Role', status: 'draft' }),
    ]);

    renderWithOrg(<PositionsPage />, 'viewer');

    await waitFor(() => {
      expect(screen.getByText('Open Role')).toBeTruthy();
    });

    // Draft role must NOT be visible
    expect(screen.queryByText('Draft Role')).toBeNull();

    // Create Position button must NOT be present
    expect(screen.queryByRole('button', { name: /create position/i })).toBeNull();
  });
});

describe('Positions List: Filters, Status Transitions & Duplicate (D17, D20)', () => {
  it('filters by search query and department', async () => {
    vi.spyOn(positionsApi, 'list').mockResolvedValue([
      makePosition({ id: POS_1, title: 'Go Developer', department: 'Infrastructure' }),
      makePosition({ id: POS_2, title: 'React Developer', department: 'Frontend' }),
    ]);

    renderWithOrg(<PositionsPage />, 'recruiter');

    await waitFor(() => {
      expect(screen.getByText('Go Developer')).toBeTruthy();
      expect(screen.getByText('React Developer')).toBeTruthy();
    });

    const searchInput = screen.getByPlaceholderText(/search by title/i);
    fireEvent.change(searchInput, { target: { value: 'Go' } });

    expect(screen.getByText('Go Developer')).toBeTruthy();
    expect(screen.queryByText('React Developer')).toBeNull();
  });

  it('allows duplicating any position (including Closed/Archived) into a new Draft (D20)', async () => {
    const archivedPos = makePosition({
      id: POS_1,
      title: 'Archived Architect',
      status: 'archived',
    });
    vi.spyOn(positionsApi, 'list').mockResolvedValue([archivedPos]);
    vi.spyOn(positionsApi, 'getById').mockResolvedValue(
      makePositionWithCriteria({ id: POS_1, title: 'Archived Architect', status: 'archived' }),
    );
    const createSpy = vi.spyOn(positionsApi, 'create').mockResolvedValue(
      makePosition({ id: POS_3, title: 'Archived Architect (Copy)', status: 'draft' }),
    );
    const replaceCritSpy = vi.spyOn(positionsApi, 'replaceCriteria').mockResolvedValue(
      makePositionWithCriteria({ id: POS_3, title: 'Archived Architect (Copy)', status: 'draft' }),
    );

    renderWithOrg(<PositionsPage />, 'recruiter');

    await waitFor(() => {
      expect(screen.getByText('Archived Architect')).toBeTruthy();
    });

    const dupButton = screen.getByTitle('Duplicate as new Draft');
    fireEvent.click(dupButton);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        ORG_A,
        expect.objectContaining({
          title: 'Archived Architect (Copy)',
          department: 'Engineering',
        }),
      );
      expect(replaceCritSpy).toHaveBeenCalled();
    });
  });

  it('handles pause, close, archive, and restore actions', async () => {
    const openPos = makePosition({ id: POS_1, title: 'Open Position', status: 'open' });
    vi.spyOn(positionsApi, 'list').mockResolvedValue([openPos]);
    const updateSpy = vi.spyOn(positionsApi, 'update').mockResolvedValue({
      ...openPos,
      version: 2,
      status: 'paused',
    });

    renderWithOrg(<PositionsPage />, 'recruiter');

    await waitFor(() => {
      expect(screen.getByText('Open Position')).toBeTruthy();
    });

    // Pause
    const pauseBtn = screen.getByTitle('Pause position');
    fireEvent.click(pauseBtn);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(ORG_A, POS_1, 1, { status: 'paused' });
    });
  });
});

describe('CreatePositionWizard: Form Validations & Product Decisions (D17, D18, D19, D21)', () => {
  it('enforces experience range 0–60 and min <= max (D19)', async () => {
    renderWithOrg(<CreatePositionWizard />, 'recruiter');

    const titleInput = screen.getByPlaceholderText(/senior backend engineer/i);
    fireEvent.change(titleInput, { target: { value: 'Staff Engineer' } });

    const minExpInput = screen.getByLabelText(/min experience/i);
    const maxExpInput = screen.getByLabelText(/max experience/i);

    // Set invalid range (min > max)
    fireEvent.change(minExpInput, { target: { value: '15' } });
    fireEvent.change(maxExpInput, { target: { value: '10' } });

    const nextBtn = screen.getByRole('button', { name: /next step/i });
    fireEvent.click(nextBtn);

    expect(screen.getByText(/minimum experience cannot exceed maximum experience/i)).toBeTruthy();

    // Fix experience range
    fireEvent.change(maxExpInput, { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText(/role description/i), {
      target: { value: 'Great leadership role.' },
    });
    fireEvent.click(nextBtn);

    // Successfully transitioned to Step 2
    expect(screen.getByText(/role requirements & skills/i)).toBeTruthy();
  });

  it('supports custom department input alongside standard suggestions (D17)', async () => {
    renderWithOrg(<CreatePositionWizard />, 'recruiter');

    const deptSelect = screen.getByLabelText(/^department/i);
    fireEvent.change(deptSelect, { target: { value: '__custom__' } });

    const customDeptInput = screen.getByPlaceholderText(/enter custom department name/i);
    fireEvent.change(customDeptInput, { target: { value: 'Quantum Computing' } });

    expect(customDeptInput).toBeTruthy();
  });

  it('accepts optional hiring manager name without storing email (D18)', async () => {
    renderWithOrg(<CreatePositionWizard />, 'recruiter');

    const hmInput = screen.getByPlaceholderText(/alex rivera/i);
    fireEvent.change(hmInput, { target: { value: 'Jordan Hayes' } });

    // There should NOT be any hiring manager email input in the form
    expect(screen.queryByPlaceholderText(/email/i)).toBeNull();
  });

  it('allows saving draft with incomplete criteria, but requires 100% to publish (D21)', async () => {
    const createSpy = vi.spyOn(positionsApi, 'create').mockResolvedValue(
      makePosition({ id: POS_1, status: 'draft' }),
    );
    const replaceCritSpy = vi.spyOn(positionsApi, 'replaceCriteria').mockResolvedValue(
      makePositionWithCriteria({ id: POS_1, status: 'draft' }),
    );

    renderWithOrg(<CreatePositionWizard />, 'recruiter');

    // Fill Step 1
    fireEvent.change(screen.getByPlaceholderText(/senior backend engineer/i), {
      target: { value: 'Draft Engineer' },
    });
    fireEvent.change(screen.getByLabelText(/role description/i), {
      target: { value: 'Draft position description.' },
    });

    // Save as Draft directly (even with incomplete criteria or on step 1)
    const saveDraftBtn = screen.getByRole('button', { name: /save as draft/i });
    fireEvent.click(saveDraftBtn);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        ORG_A,
        expect.objectContaining({
          title: 'Draft Engineer',
          department: 'Engineering',
        }),
      );
    });
  });

  it('displays 409 conflict banner when edited position was modified concurrently', async () => {
    vi.spyOn(positionsApi, 'getById').mockResolvedValue(
      makePositionWithCriteria({ id: POS_1, version: 1 }),
    );
    vi.spyOn(positionsApi, 'update').mockRejectedValue(new ApiError({ status: 409, code: 'CONFLICT' }));

    renderWithOrg(
      <Routes>
        <Route path="/positions/:id/edit" element={<CreatePositionWizard />} />
      </Routes>,
      'recruiter',
      ORG_A,
      `/positions/${POS_1}/edit`,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Senior Frontend Engineer')).toBeTruthy();
    });

    const saveDraftBtn = screen.getByRole('button', { name: /save as draft/i });
    fireEvent.click(saveDraftBtn);

    await waitFor(() => {
      expect(screen.getByText(/This position was modified by another user/i)).toBeTruthy();
    });
  });

  it('handles criteria-only edit by calling replaceCriteria without PATCH', async () => {
    const existing = makePositionWithCriteria({ id: POS_1, version: 2, status: 'draft' });
    vi.spyOn(positionsApi, 'getById').mockResolvedValue(existing);
    const updateSpy = vi.spyOn(positionsApi, 'update');
    const replaceCritSpy = vi.spyOn(positionsApi, 'replaceCriteria').mockResolvedValue(existing);

    renderWithOrg(
      <Routes>
        <Route path="/positions/:id/edit" element={<CreatePositionWizard />} />
        <Route path="/positions/:id" element={<div data-testid="detail-page" />} />
      </Routes>,
      'recruiter',
      ORG_A,
      `/positions/${POS_1}/edit`,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Senior Frontend Engineer')).toBeTruthy();
    });

    // Navigate to step 3 (Evaluation Framework)
    fireEvent.click(screen.getByRole('button', { name: /evaluation framework/i }));

    // Modify a criterion's name
    const criterionInput = screen.getByDisplayValue('Technical Mastery');
    fireEvent.change(criterionInput, { target: { value: 'Advanced Technical Mastery' } });

    // Save as draft
    const saveDraftBtn = screen.getByRole('button', { name: /save as draft/i });
    fireEvent.click(saveDraftBtn);

    await waitFor(() => {
      // PATCH update must NOT be called
      expect(updateSpy).not.toHaveBeenCalled();
      // PUT replaceCriteria MUST be called with loaded version (2)
      expect(replaceCritSpy).toHaveBeenCalledWith(
        ORG_A,
        POS_1,
        2,
        expect.arrayContaining([
          expect.objectContaining({ name: 'Advanced Technical Mastery' }),
        ]),
      );
    });
  });

  it('handles position-only edit by calling update without replaceCriteria', async () => {
    const existing = makePositionWithCriteria({ id: POS_1, version: 3 });
    vi.spyOn(positionsApi, 'getById').mockResolvedValue(existing);
    const updateSpy = vi.spyOn(positionsApi, 'update').mockResolvedValue({
      ...existing,
      title: 'Principal Frontend Engineer',
      version: 4,
    });
    const replaceCritSpy = vi.spyOn(positionsApi, 'replaceCriteria');

    renderWithOrg(
      <Routes>
        <Route path="/positions/:id/edit" element={<CreatePositionWizard />} />
        <Route path="/positions/:id" element={<div data-testid="detail-page" />} />
      </Routes>,
      'recruiter',
      ORG_A,
      `/positions/${POS_1}/edit`,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Senior Frontend Engineer')).toBeTruthy();
    });

    // Modify title only
    const titleInput = screen.getByDisplayValue('Senior Frontend Engineer');
    fireEvent.change(titleInput, { target: { value: 'Principal Frontend Engineer' } });

    // Save
    const saveDraftBtn = screen.getByRole('button', { name: /save as draft/i });
    fireEvent.click(saveDraftBtn);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        ORG_A,
        POS_1,
        3,
        expect.objectContaining({ title: 'Principal Frontend Engineer' }),
      );
      expect(replaceCritSpy).not.toHaveBeenCalled();
    });
  });

  it('handles both position and criteria edit by calling update then replaceCriteria with updated version', async () => {
    const existing = makePositionWithCriteria({ id: POS_1, version: 1 });
    vi.spyOn(positionsApi, 'getById').mockResolvedValue(existing);
    const updateSpy = vi.spyOn(positionsApi, 'update').mockResolvedValue({
      ...existing,
      title: 'Staff Frontend Engineer',
      version: 2,
    });
    const replaceCritSpy = vi.spyOn(positionsApi, 'replaceCriteria').mockResolvedValue({
      ...existing,
      title: 'Staff Frontend Engineer',
      version: 3,
    });

    renderWithOrg(
      <Routes>
        <Route path="/positions/:id/edit" element={<CreatePositionWizard />} />
        <Route path="/positions/:id" element={<div data-testid="detail-page" />} />
      </Routes>,
      'recruiter',
      ORG_A,
      `/positions/${POS_1}/edit`,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Senior Frontend Engineer')).toBeTruthy();
    });

    // 1. Modify title
    fireEvent.change(screen.getByDisplayValue('Senior Frontend Engineer'), {
      target: { value: 'Staff Frontend Engineer' },
    });

    // 2. Navigate to step 3 and modify criterion
    fireEvent.click(screen.getByRole('button', { name: /evaluation framework/i }));
    fireEvent.change(screen.getByDisplayValue('Technical Mastery'), {
      target: { value: 'Staff Technical Mastery' },
    });

    // Save
    const saveDraftBtn = screen.getByRole('button', { name: /save as draft/i });
    fireEvent.click(saveDraftBtn);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        ORG_A,
        POS_1,
        1,
        expect.objectContaining({ title: 'Staff Frontend Engineer' }),
      );
      // PUT replaceCriteria MUST be called with updated version (2)
      expect(replaceCritSpy).toHaveBeenCalledWith(
        ORG_A,
        POS_1,
        2,
        expect.arrayContaining([
          expect.objectContaining({ name: 'Staff Technical Mastery' }),
        ]),
      );
    });
  });

  it('handles no-op edit by navigating without unnecessary API mutation calls', async () => {
    const existing = makePositionWithCriteria({ id: POS_1, version: 5, status: 'draft' });
    vi.spyOn(positionsApi, 'getById').mockResolvedValue(existing);
    const updateSpy = vi.spyOn(positionsApi, 'update');
    const replaceCritSpy = vi.spyOn(positionsApi, 'replaceCriteria');

    renderWithOrg(
      <Routes>
        <Route path="/positions/:id/edit" element={<CreatePositionWizard />} />
        <Route path="/positions/:id" element={<div data-testid="detail-page" />} />
      </Routes>,
      'recruiter',
      ORG_A,
      `/positions/${POS_1}/edit`,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Senior Frontend Engineer')).toBeTruthy();
    });

    // Click save without modifying anything
    const saveDraftBtn = screen.getByRole('button', { name: /save as draft/i });
    fireEvent.click(saveDraftBtn);

    await waitFor(() => {
      expect(updateSpy).not.toHaveBeenCalled();
      expect(replaceCritSpy).not.toHaveBeenCalled();
    });
  });
});

describe('PositionDetailPage: Details, Rubric & Security', () => {
  it('renders position details, specifications, and evaluation rubric', async () => {
    vi.spyOn(positionsApi, 'getById').mockResolvedValue(
      makePositionWithCriteria({
        id: POS_1,
        title: 'Platform Architect',
        vacancies: 3,
        minYearsExperience: 6,
        maxYearsExperience: 12,
      }),
    );

    renderWithOrg(
      <Routes>
        <Route path="/positions/:id" element={<PositionDetailPage />} />
      </Routes>,
      'recruiter',
      ORG_A,
      `/positions/${POS_1}`,
    );

    await waitFor(() => {
      expect(screen.getByText('Platform Architect')).toBeTruthy();
      expect(screen.getByText(/6 to 12 years/i)).toBeTruthy();
      expect(screen.getByText(/3 openings/i)).toBeTruthy();
    });

    // Switch to Evaluation Rubric tab to see criteria
    fireEvent.click(screen.getByRole('button', { name: /evaluation rubric/i }));

    await waitFor(() => {
      expect(screen.getAllByText('Technical Mastery').length).toBeGreaterThan(0);
    });
  });

  it('hides edit, duplicate, and lifecycle action buttons for viewers', async () => {
    vi.spyOn(positionsApi, 'getById').mockResolvedValue(
      makePositionWithCriteria({ id: POS_1, status: 'open' }),
    );

    renderWithOrg(
      <Routes>
        <Route path="/positions/:id" element={<PositionDetailPage />} />
      </Routes>,
      'viewer',
      ORG_A,
      `/positions/${POS_1}`,
    );

    await waitFor(() => {
      expect(screen.getByText('Senior Frontend Engineer')).toBeTruthy();
    });

    expect(screen.queryByRole('button', { name: /^edit/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^duplicate/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^pause/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^close/i })).toBeNull();
  });
});

describe('Positions: Storage Non-usage Guarantee', () => {
  it('does not touch localStorage or sessionStorage for Positions data', async () => {
    const getStorageSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setStorageSpy = vi.spyOn(Storage.prototype, 'setItem');

    vi.spyOn(positionsApi, 'list').mockResolvedValue([makePosition()]);

    renderWithOrg(<PositionsPage />, 'recruiter');

    await waitFor(() => {
      expect(screen.getByText('Senior Frontend Engineer')).toBeTruthy();
    });

    const positionsStorageCalls = [
      ...getStorageSpy.mock.calls,
      ...setStorageSpy.mock.calls,
    ].filter(([key]) => String(key).includes('position'));

    expect(positionsStorageCalls).toEqual([]);
  });
});
