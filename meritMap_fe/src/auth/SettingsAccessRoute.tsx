import React, { Fragment } from 'react';
import { Outlet, useOutletContext } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useProfile } from '../profile/useProfile';
import { useOrganizations } from '../organization/useOrganizations';

/**
 * Layout route element for Settings, which holds NO hiring data and therefore does not need a
 * resolved organization scope. It is shown once authentication, the profile request and the
 * organization request have all FINISHED (successfully or not). In particular a failed organization
 * load no longer hides Settings, so the user can still reach it.
 *
 * It is keyed by the user id so one account's Settings state is never carried to another account.
 * It deliberately does not render hiring routes; those stay behind {@link HiringScopeGate}.
 */
export const SettingsAccessRoute: React.FC = () => {
  const { user, loading } = useAuth();
  const { status: profileStatus } = useProfile();
  const { status: organizationsStatus } = useOrganizations();
  const context = useOutletContext();

  const settled = (status: string): boolean => status === 'ready' || status === 'error';

  if (loading || user === null || !settled(profileStatus) || !settled(organizationsStatus)) {
    return (
      <div className="page-container">
        <p className="page-subtitle" role="status">
          Loading…
        </p>
      </div>
    );
  }

  return (
    <Fragment key={user.id}>
      <Outlet context={context} />
    </Fragment>
  );
};
