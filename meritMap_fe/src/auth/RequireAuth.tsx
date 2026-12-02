import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import { AuthLoading } from './AuthLoading';
import type { ReturnLocation } from './returnLocation';
import { ProfileProvider } from '../profile/ProfileContext';
import { OrganizationProvider } from '../organization/OrganizationContext';

/**
 * Layout route guard for the authenticated app.
 *
 * - While the initial session restoration is running it renders a placeholder and makes NO routing
 *   decision (so a signed-in user is never bounced to /login on page load).
 * - Signed in: renders the nested routes.
 * - Signed out (or Supabase not configured): redirects to /login, remembering the requested
 *   location so it can be restored after login.
 */
export const RequireAuth: React.FC = () => {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return <AuthLoading />;

  if (session === null) {
    const from: ReturnLocation = {
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
    };
    return <Navigate to="/login" replace state={{ from }} />;
  }

  // The profile is only fetched inside the authenticated app (never on the public candidate portal). Organizations follow the same rule.
  return (
    <ProfileProvider>
      <OrganizationProvider>
        <Outlet />
      </OrganizationProvider>
    </ProfileProvider>
  );
};
