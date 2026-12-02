import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Auth, the app shell and the profile/organization data are not under test here: what matters is
// which page each URL renders. The guard and layout are replaced by pass-through outlets.
vi.mock('../src/auth/RequireAuth', () => ({ RequireAuth: () => <Outlet /> }));
vi.mock('../src/auth/PublicOnly', () => ({ PublicOnly: () => <Outlet /> }));
vi.mock('../src/layouts/AppLayout', () => ({ AppLayout: () => <Outlet /> }));
// The scope gate and the settings access route need auth/organization/profile context. They are
// covered by hiringScopeGate.test.tsx and settingsAccess.test.tsx; here they are pass-throughs.
vi.mock('../src/auth/HiringScopeGate', () => ({ HiringScopeRoute: () => <Outlet /> }));
vi.mock('../src/auth/SettingsAccessRoute', () => ({ SettingsAccessRoute: () => <Outlet /> }));
vi.mock('../src/pages/Positions/PositionsPage', () => ({
  PositionsPage: () => <div>positions-list-page</div>,
}));
vi.mock('../src/pages/Positions/CreatePositionWizard', () => ({
  CreatePositionWizard: () => <div>create-position-wizard</div>,
}));
vi.mock('../src/pages/Positions/PositionDetailPage', () => ({
  PositionDetailPage: () => <div>position-detail-page</div>,
}));
vi.mock('../src/pages/Settings/SettingsPage', () => ({
  SettingsPage: () => <div>settings-page</div>,
}));
vi.mock('../src/pages/Auth/LoginPage', () => ({ LoginPage: () => <div>login-page</div> }));
vi.mock('../src/pages/Auth/SignupPage', () => ({ SignupPage: () => <div>signup-page</div> }));

import { AppRoutes } from '../src/routes/AppRoutes';

const UNAVAILABLE = 'Unavailable until backend integration is ready';

function renderAt(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('hiring routes (Phase 0 containment)', () => {
  const CONTAINED_HIRING_PATHS: ReadonlyArray<readonly [string, string]> = [
    ['/dashboard', 'Overview'],
    ['/candidates', 'Candidates'],
    ['/candidates/new', 'Candidates'],
    ['/candidates/compare', 'Candidates'],
    ['/candidates/cand_david_kim', 'Candidates'],
    ['/invitations', 'Portal Invites'],
    ['/interviews', 'Interviews'],
    ['/interviews/int_1', 'Interviews'],
    ['/interviews/int_1/scorecard', 'Interviews'],
    ['/analytics', 'Analytics'],
    ['/copilot', 'AI Copilot'],
  ];

  it('renders live positions module routes', () => {
    renderAt('/positions');
    expect(screen.getByText('positions-list-page')).toBeTruthy();
    cleanup();

    renderAt('/positions/new');
    expect(screen.getByText('create-position-wizard')).toBeTruthy();
    cleanup();

    renderAt('/positions/99999999-9999-4999-8999-999999999999');
    expect(screen.getByText('position-detail-page')).toBeTruthy();
    cleanup();

    renderAt('/positions/99999999-9999-4999-8999-999999999999/edit');
    expect(screen.getByText('create-position-wizard')).toBeTruthy();
    cleanup();
  });

  it.each(CONTAINED_HIRING_PATHS)('%s shows only the unavailable state', (path, title) => {
    renderAt(path);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
    expect(screen.getByText(UNAVAILABLE)).toBeTruthy();
  });

  it('does not read any hiring data from browser storage while rendering hiring routes', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    for (const [path] of CONTAINED_HIRING_PATHS) {
      renderAt(path);
      cleanup();
    }
    const hiringReads = getItem.mock.calls.filter(([key]) => String(key).startsWith('meritmap_'));
    expect(hiringReads).toEqual([]);
  });

  it('shows no seeded demo record on any hiring route', () => {
    const SEEDED = ['David Kim', 'Amara Okafor', 'Michael Chen', 'Sophia Patel', 'Alex Morgan'];
    for (const [path] of CONTAINED_HIRING_PATHS) {
      renderAt(path);
      const text = document.body.textContent ?? '';
      SEEDED.forEach((name) => expect(text).not.toContain(name));
      cleanup();
    }
  });

  it('keeps settings reachable', () => {
    renderAt('/settings');
    expect(screen.getByText('settings-page')).toBeTruthy();
  });

  it('redirects unknown paths to the (unavailable) dashboard', () => {
    renderAt('/something-else');
    expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy();
  });
});

describe('candidate portal (Phase 0 containment)', () => {
  const PORTAL_PATHS = [
    '/candidate-portal/inv_david_kim_01',
    '/candidate-portal/inv_david_kim_01/welcome',
    '/candidate-portal/inv_david_kim_01/profile',
    '/candidate-portal/inv_david_kim_01/review',
    '/candidate-portal/inv_david_kim_01/success',
    '/candidate-portal/does-not-exist',
    '/candidate-portal/does-not-exist/skills',
  ];

  it.each(PORTAL_PATHS)('%s shows the same generic unavailable page', (path) => {
    renderAt(path);
    expect(
      screen.getByRole('heading', { name: 'The candidate portal is currently unavailable' }),
    ).toBeTruthy();
  });

  it('reveals nothing about the invitation id and reads no storage', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    renderAt('/candidate-portal/inv_david_kim_01/profile');
    const text = document.body.textContent ?? '';
    expect(text).not.toContain('inv_david_kim_01');
    expect(text).not.toContain('David Kim');
    expect(getItem).not.toHaveBeenCalled();
  });
});
