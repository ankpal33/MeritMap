import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Status = 'idle' | 'loading' | 'ready' | 'error';

const authState: { user: { id: string } | null; loading: boolean } = {
  user: { id: 'user-a' },
  loading: false,
};
const profileState: { status: Status } = { status: 'ready' };
const orgState: { selectedOrganization: { id: string } | null; status: Status } = {
  selectedOrganization: { id: 'org-1' },
  status: 'ready',
};

vi.mock('../src/auth/useAuth', () => ({ useAuth: () => authState }));
vi.mock('../src/profile/useProfile', () => ({ useProfile: () => profileState }));
vi.mock('../src/organization/useOrganizations', () => ({ useOrganizations: () => orgState }));

// The real gate and the real settings route are under test. Everything else is a stub.
vi.mock('../src/auth/RequireAuth', () => ({ RequireAuth: () => <Outlet /> }));
vi.mock('../src/auth/PublicOnly', () => ({ PublicOnly: () => <Outlet /> }));
vi.mock('../src/layouts/AppLayout', () => ({ AppLayout: () => <Outlet /> }));
vi.mock('../src/pages/Settings/SettingsPage', () => ({
  SettingsPage: () => <div data-testid="settings-page">settings-page</div>,
}));
vi.mock('../src/pages/Auth/LoginPage', () => ({ LoginPage: () => <div>login-page</div> }));
vi.mock('../src/pages/Auth/SignupPage', () => ({ SignupPage: () => <div>signup-page</div> }));

import { AppRoutes } from '../src/routes/AppRoutes';

const HIRING_PATHS = ['/dashboard', '/candidates', '/interviews', '/analytics', '/copilot'];

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

const hiringContentVisible = (): boolean =>
  (document.body.textContent ?? '').includes('Unavailable until backend integration is ready');

beforeEach(() => {
  authState.user = { id: 'user-a' };
  authState.loading = false;
  profileState.status = 'ready';
  orgState.selectedOrganization = { id: 'org-1' };
  orgState.status = 'ready';
});

afterEach(cleanup);

describe('/settings when organization loading fails', () => {
  beforeEach(() => {
    orgState.selectedOrganization = null;
    orgState.status = 'error';
  });

  it('stays reachable once auth and the profile request have finished', () => {
    renderAt('/settings');
    expect(screen.getByTestId('settings-page')).toBeTruthy();
  });

  it('stays reachable even if the profile request also failed (it has finished)', () => {
    profileState.status = 'error';
    renderAt('/settings');
    expect(screen.getByTestId('settings-page')).toBeTruthy();
  });

  it.each(HIRING_PATHS)('keeps %s blocked and shows no hiring content', (path) => {
    renderAt(path);
    expect(screen.queryByTestId('settings-page')).toBeNull();
    expect(hiringContentVisible()).toBe(false);
    expect(screen.getByRole('status').textContent).toContain('Workspace unavailable');
  });

  it('keeps unknown paths (redirected to the dashboard) blocked', () => {
    renderAt('/does-not-exist');
    expect(hiringContentVisible()).toBe(false);
  });
});

describe('/settings is still gated on authentication and profile loading', () => {
  it('is not shown while auth is still restoring', () => {
    authState.loading = true;
    renderAt('/settings');
    expect(screen.queryByTestId('settings-page')).toBeNull();
  });

  it('is not shown without a user', () => {
    authState.user = null;
    renderAt('/settings');
    expect(screen.queryByTestId('settings-page')).toBeNull();
  });

  it('is not shown while the profile is still loading', () => {
    profileState.status = 'loading';
    renderAt('/settings');
    expect(screen.queryByTestId('settings-page')).toBeNull();
  });

  it('is not shown while the organization request is still in flight', () => {
    orgState.selectedOrganization = null;
    orgState.status = 'loading';
    renderAt('/settings');
    expect(screen.queryByTestId('settings-page')).toBeNull();
  });
});

describe('hiring routes need a resolved organization scope', () => {
  it.each(HIRING_PATHS)('%s is blocked while organizations are loading', (path) => {
    orgState.selectedOrganization = null;
    orgState.status = 'loading';
    renderAt(path);
    expect(hiringContentVisible()).toBe(false);
    expect(screen.getByRole('status').textContent).toContain('Loading workspace');
  });

  it.each(HIRING_PATHS)('%s is blocked while auth is restoring', (path) => {
    authState.loading = true;
    renderAt(path);
    expect(hiringContentVisible()).toBe(false);
  });

  it.each(HIRING_PATHS)('%s renders only the unavailable screen once the scope is resolved', (path) => {
    renderAt(path);
    expect(hiringContentVisible()).toBe(true);
  });

  it('settings is also available in the normal resolved case', () => {
    renderAt('/settings');
    expect(screen.getByTestId('settings-page')).toBeTruthy();
  });
});
