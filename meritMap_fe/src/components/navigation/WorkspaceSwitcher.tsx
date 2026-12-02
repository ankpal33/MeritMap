import React, { useState, useRef, useEffect } from 'react';
import { ChevronsUpDown, Check, Building2, Plus } from 'lucide-react';
import { useOrganizations } from '../../organization/useOrganizations';
import { CreateOrganizationModal } from './CreateOrganizationModal';

interface WorkspaceSwitcherProps {
  collapsed?: boolean;
}

/** Up to two initials from an organization name, for the badge. */
function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .map((part) => Array.from(part)[0] ?? '')
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return letters || '?';
}

const ROLE_LABELS: Readonly<Record<string, string>> = {
  owner: 'Owner',
  admin: 'Admin',
  recruiter: 'Recruiter',
  interviewer: 'Interviewer',
  viewer: 'Viewer',
};

export const WorkspaceSwitcher: React.FC<WorkspaceSwitcherProps> = ({ collapsed }) => {
  const { organizations, selectedOrganization, status, error, reload, selectOrganization } =
    useOrganizations();
  const [isOpen, setIsOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // What the trigger shows. Real organization data only: nothing here is a mock workspace.
  let badge = '…';
  let title = 'Loading workspaces…';
  let subtitle: string | undefined;
  if (selectedOrganization !== null) {
    badge = initialsOf(selectedOrganization.name);
    title = selectedOrganization.name;
    subtitle = ROLE_LABELS[selectedOrganization.role];
  } else if (status === 'error') {
    badge = '!';
    title = 'Workspaces unavailable';
    subtitle = 'Open to retry';
  } else if (status === 'ready') {
    badge = '+';
    title = 'No workspace yet';
    subtitle = 'Create your first';
  }

  const closeCreate = React.useCallback(() => setCreating(false), []);
  const createModal = creating ? <CreateOrganizationModal onClose={closeCreate} /> : null;

  if (collapsed) {
    return (
      <div className="sidebar-workspace flex-center" title={subtitle ? `${title} (${subtitle})` : title}>
        <div className="workspace-badge">{badge}</div>
        {createModal}
      </div>
    );
  }

  return (
    <div className="sidebar-workspace" ref={dropdownRef}>
      <button
        type="button"
        className="workspace-button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <div className="workspace-badge">{badge}</div>
        <div className="workspace-details">
          <div className="workspace-title text-truncate">{title}</div>
          {subtitle && <div className="workspace-plan text-truncate">{subtitle}</div>}
        </div>
        <ChevronsUpDown size={15} className="workspace-dropdown-icon" />
      </button>

      {isOpen && (
        <div className="workspace-dropdown">
          <div className="workspace-dropdown-label">WORKSPACES</div>

          {status === 'loading' && organizations.length === 0 && (
            <div className="workspace-state" role="status">
              Loading workspaces…
            </div>
          )}

          {status === 'error' && (
            <div className="workspace-state workspace-state-error" role="alert">
              <span>{error?.message ?? 'Could not load workspaces.'}</span>
              <button type="button" className="sidebar-profile-retry" onClick={reload}>
                Retry
              </button>
            </div>
          )}

          {status === 'ready' && organizations.length === 0 && (
            <div className="workspace-state" role="status">
              You do not belong to any workspace yet.
            </div>
          )}

          {organizations.map((organization) => {
            const active = organization.id === selectedOrganization?.id;
            return (
              <button
                key={organization.id}
                type="button"
                className={`workspace-item ${active ? 'active' : ''}`}
                aria-current={active ? 'true' : undefined}
                onClick={() => {
                  selectOrganization(organization.id);
                  setIsOpen(false);
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <Building2 size={14} />
                  <span className="text-truncate">{organization.name}</span>
                </div>
                {active && <Check size={14} color="#818cf8" />}
              </button>
            );
          })}

          <button
            type="button"
            className="workspace-item workspace-item-create"
            onClick={() => {
              setIsOpen(false);
              setCreating(true);
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={14} />
              <span>Create workspace</span>
            </div>
          </button>
        </div>
      )}
      {createModal}
    </div>
  );
};
