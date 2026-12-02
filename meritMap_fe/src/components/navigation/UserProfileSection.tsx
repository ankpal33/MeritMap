import React, { useEffect, useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../auth/useAuth';
import { useCurrentIdentity } from '../../profile/useCurrentIdentity';
import { Avatar } from '../common/Avatar';

interface UserProfileSectionProps {
  collapsed?: boolean;
}

export const UserProfileSection: React.FC<UserProfileSectionProps> = ({ collapsed }) => {
  const { signOut } = useAuth();
  const identity = useCurrentIdentity();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  // A successful sign-out unmounts the app shell (RequireAuth redirects), so guard late updates.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleSignOut = async (): Promise<void> => {
    if (signingOut) return;
    setSignOutError(null);
    setSigningOut(true);
    const result = await signOut();
    if (!mounted.current) return;
    setSigningOut(false);
    // On failure the session is untouched, so the user remains (correctly) shown as signed in.
    if (!result.ok) setSignOutError('Could not sign out. Please try again.');
  };

  const signOutButton = (
    <button
      type="button"
      className="sidebar-signout-button"
      onClick={handleSignOut}
      disabled={signingOut}
      title="Sign out"
      aria-label={signingOut ? 'Signing out' : 'Sign out'}
    >
      <LogOut size={16} />
    </button>
  );

  const errorMessage = signOutError !== null && (
    <div className="sidebar-signout-error" role="alert">
      {signOutError}
    </div>
  );

  // A profile failure never affects the session; offer a retry beside the identity.
  const profileRetry = identity.status === 'error' && (
    <div className="sidebar-profile-error" role="status">
      <span>{identity.errorMessage ?? 'Profile unavailable.'}</span>
      <button type="button" className="sidebar-profile-retry" onClick={identity.retry}>
        Retry
      </button>
    </div>
  );

  if (collapsed) {
    return (
      <div className="sidebar-footer sidebar-footer-collapsed" title={identity.secondaryText ? `${identity.displayName} • ${identity.secondaryText}` : identity.displayName}>
        <div className="user-avatar-wrapper">
          <Avatar key={identity.avatarUrl ?? 'none'} src={identity.avatarUrl ?? undefined} name={identity.displayName} size="md" />
          <span className="user-online-badge" />
        </div>
        {signOutButton}
        {errorMessage}
        {profileRetry}
      </div>
    );
  }

  return (
    <div className="sidebar-footer">
      <div className="sidebar-footer-row">
        <button type="button" className="user-profile-button" title="View Account Settings">
          <div className="user-avatar-wrapper">
            <Avatar key={identity.avatarUrl ?? 'none'} src={identity.avatarUrl ?? undefined} name={identity.displayName} size="md" />
            <span className="user-online-badge" />
          </div>
          <div className="user-meta">
            <div className="user-name text-truncate">{identity.displayName}</div>
            {identity.secondaryText && (
              <div className="user-role text-truncate">{identity.secondaryText}</div>
            )}
          </div>
        </button>
        {signOutButton}
      </div>
      {errorMessage}
      {profileRetry}
    </div>
  );
};
