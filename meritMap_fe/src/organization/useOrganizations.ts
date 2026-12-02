import { useContext } from 'react';
import { OrganizationContext, type OrganizationContextValue } from './OrganizationContext';

/** Access the signed-in user's organizations. Must be used inside `<OrganizationProvider>`. */
export function useOrganizations(): OrganizationContextValue {
  const context = useContext(OrganizationContext);
  if (context === undefined) {
    throw new Error('useOrganizations must be used within an OrganizationProvider.');
  }
  return context;
}

/** Convenience for future hiring modules: the currently selected organization, or `null`. */
export function useSelectedOrganization(): OrganizationContextValue['selectedOrganization'] {
  return useOrganizations().selectedOrganization;
}
