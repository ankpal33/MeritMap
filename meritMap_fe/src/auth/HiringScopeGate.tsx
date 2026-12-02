import React, { Fragment, useLayoutEffect, useState } from 'react';
import { Outlet, useOutletContext } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useOrganizations } from '../organization/useOrganizations';
import { resetHiringState } from '../services/hiringStateRegistry';

interface HiringScopeGateProps {
  readonly children: React.ReactNode;
}

const Placeholder: React.FC<{ readonly message: string }> = ({ message }) => (
  <div className="page-container">
    <p className="page-subtitle" role="status">
      {message}
    </p>
  </div>
);

/**
 * One instance per scope. Its readiness lives in its OWN state, which starts `false` for every new
 * instance, so a brand-new scope can never render children before this instance has reset hiring
 * state. This only works because the gate gives it `key={scope}`: with the same instance reused
 * across scopes, `ready` would stay `true` and children would render under the new scope BEFORE
 * the reset effect runs. The key is therefore what guarantees both the reset-before-render order
 * and the discarding of component-local state.
 */
const ScopeBoundary: React.FC<HiringScopeGateProps> = ({ children }) => {
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    resetHiringState();
    setReady(true); // re-renders synchronously, before paint
    return () => resetHiringState(); // scope change, unresolved scope, or sign-out
  }, []);

  return ready ? <Fragment>{children}</Fragment> : <Placeholder message="Loading workspace…" />;
};

/**
 * Phase 0 containment: renders its children ONLY for a resolved user + organization scope, and
 * only after the legacy in-memory hiring state has been reset for that scope.
 *
 * - The scope is `userId:organizationId`. It is "resolved" when auth has finished, a user is known,
 *   AND either an organization is selected or the organization list has finished loading and is
 *   empty. While auth restores, while organizations load, after a user switch (another account's
 *   organization state is invisible) or after a failed load there is NO scope: children are not
 *   rendered at all.
 * - A new scope mounts a fresh, keyed {@link ScopeBoundary}: it renders no children, resets hiring
 *   state in a layout effect, and only then mounts the children. No routed child can read a service
 *   (render body or effect) before the reset, and all component-local state is discarded.
 * - Token refreshes keep the same ids, so the scope string is unchanged: no reset, no remount.
 *
 * Mount it around hiring routes only, so the header, sidebar and workspace switcher stay mounted.
 * This is containment, not authorization: the backend and RLS remain the security boundary.
 */
export const HiringScopeGate: React.FC<HiringScopeGateProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const { selectedOrganization, status } = useOrganizations();

  const userId = loading ? null : (user?.id ?? null);
  const organizationId = selectedOrganization?.id ?? null;

  // A user with no organizations (list loaded, empty) is a definite, resolved scope.
  const resolved = userId !== null && (organizationId !== null || status === 'ready');

  if (!resolved) {
    return (
      <Placeholder
        message={
          userId !== null && status === 'error'
            ? 'Workspace unavailable. Use the workspace menu to retry.'
            : 'Loading workspace…'
        }
      />
    );
  }

  const scope = `${userId}:${organizationId ?? 'none'}`;
  return <ScopeBoundary key={scope}>{children}</ScopeBoundary>;
};

/** Layout route element: everything nested under it is gated by {@link HiringScopeGate}. */
export const HiringScopeRoute: React.FC = () => {
  // Forward the layout's outlet context (e.g. onOpenCopilot) through this extra Outlet.
  const context = useOutletContext();
  return (
    <HiringScopeGate>
      <Outlet context={context} />
    </HiringScopeGate>
  );
};
