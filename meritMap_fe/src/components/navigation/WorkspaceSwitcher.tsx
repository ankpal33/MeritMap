import React, { useState, useRef, useEffect } from 'react';
import { ChevronsUpDown, Check, Building2 } from 'lucide-react';
import { Workspace } from '../../types';
import { currentWorkspace, workspacesList } from '../../services/mockData';

interface WorkspaceSwitcherProps {
  collapsed?: boolean;
}

export const WorkspaceSwitcher: React.FC<WorkspaceSwitcherProps> = ({ collapsed }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace>(currentWorkspace);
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

  if (collapsed) {
    return (
      <div className="sidebar-workspace flex-center" title={`${selectedWorkspace.name} (${selectedWorkspace.tier})`}>
        <div className="workspace-badge">{selectedWorkspace.logo}</div>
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
      >
        <div className="workspace-badge">{selectedWorkspace.logo}</div>
        <div className="workspace-details">
          <div className="workspace-title text-truncate">{selectedWorkspace.name}</div>
          <div className="workspace-plan text-truncate">{selectedWorkspace.tier}</div>
        </div>
        <ChevronsUpDown size={15} className="workspace-dropdown-icon" />
      </button>

      {isOpen && (
        <div className="workspace-dropdown">
          <div style={{ padding: '4px 8px', fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>
            WORKSPACES
          </div>
          {workspacesList.map((ws) => (
            <button
              key={ws.id}
              type="button"
              className={`workspace-item ${ws.id === selectedWorkspace.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedWorkspace(ws);
                setIsOpen(false);
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Building2 size={14} />
                <span>{ws.name}</span>
              </div>
              {ws.id === selectedWorkspace.id && <Check size={14} color="#818cf8" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
