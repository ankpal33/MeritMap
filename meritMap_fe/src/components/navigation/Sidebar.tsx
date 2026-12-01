import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Send,
  Calendar,
  BarChart3,
  Sparkles,
  Settings,
  ChevronLeft,
  ChevronRight,
  Compass
} from 'lucide-react';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';
import { UserProfileSection } from './UserProfileSection';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenCopilot: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenCopilot
}) => {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Overview',
      path: '/dashboard',
      icon: <LayoutDashboard size={19} />
    },
    {
      id: 'positions',
      label: 'Positions',
      path: '/positions',
      icon: <Briefcase size={19} />,
      badge: 8
    },
    {
      id: 'candidates',
      label: 'Candidates',
      path: '/candidates',
      icon: <Users size={19} />,
      badge: 124
    },
    {
      id: 'invitations',
      label: 'Portal Invites',
      path: '/invitations',
      icon: <Send size={19} />
    },
    {
      id: 'interviews',
      label: 'Interviews',
      path: '/interviews',
      icon: <Calendar size={19} />,
      badge: 16
    },
    {
      id: 'analytics',
      label: 'Analytics',
      path: '/analytics',
      icon: <BarChart3 size={19} />
    },
    {
      id: 'copilot',
      label: 'AI Copilot',
      path: '/copilot',
      icon: <Sparkles size={19} />
    },
    {
      id: 'settings',
      label: 'Settings',
      path: '/settings',
      icon: <Settings size={19} />
    }
  ];

  return (
    <aside className={`app-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      {/* Sidebar Header & Brand Logo */}
      <div className="sidebar-header">
        <NavLink to="/dashboard" className="brand-container" onClick={onCloseMobile}>
          <div className="brand-logo-mark">
            <Compass size={20} strokeWidth={2.2} />
          </div>
          {!collapsed && (
            <div className="brand-info">
              <div className="brand-name">
                MeritMap
                <span className="brand-tag">ENTERPRISE</span>
              </div>
              <span className="brand-subtitle">Hire with clarity</span>
            </div>
          )}
        </NavLink>

        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Workspace Switcher */}
      <WorkspaceSwitcher collapsed={collapsed} />

      {/* Main Navigation */}
      <nav className="sidebar-nav">
        {!collapsed && <div className="nav-section-label">MAIN MENU</div>}
        {navItems.map((item) => (
          <NavLink
            key={item.id}
            to={item.path}
            className={({ isActive }) =>
              `nav-link-item ${isActive ? 'active' : ''}`
            }
            onClick={onCloseMobile}
            title={collapsed ? item.label : undefined}
          >
            <span className="nav-link-icon">{item.icon}</span>
            {!collapsed && (
              <>
                <span className="nav-link-text">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="nav-link-badge">{item.badge}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Contextual Copilot Prompt Banner (when not collapsed) */}
      {!collapsed && (
        <div className="sidebar-copilot-card">
          <div className="sidebar-copilot-header">
            <Sparkles size={16} />
            <span>AI Copilot</span>
          </div>
          <div className="sidebar-copilot-desc">
            Evidence-backed candidate analysis & structured rubrics.
          </div>
          <button
            type="button"
            className="sidebar-copilot-btn"
            onClick={onOpenCopilot}
          >
            <Sparkles size={13} />
            <span>Open Copilot</span>
          </button>
        </div>
      )}

      {/* User Profile Footer */}
      <UserProfileSection collapsed={collapsed} />
    </aside>
  );
};
