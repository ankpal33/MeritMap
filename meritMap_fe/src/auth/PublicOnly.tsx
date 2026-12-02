import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import { AuthLoading } from './AuthLoading';
import { resolveReturnPath } from './returnLocation';

/**
 * Layout route for pages that only make sense when signed out (login, signup).
 *
 * Signed-in users are redirected into the app, back to the location preserved by {@link RequireAuth}
 * when there is one. This is also what completes a successful login or an immediate-session signup:
 * the session change re-renders this guard, which performs the navigation.
 */
export const PublicOnly: React.FC = () => {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return <AuthLoading />;

  if (session !== null) {
    return <Navigate to={resolveReturnPath(location.state)} replace />;
  }

  return <Outlet />;
};
