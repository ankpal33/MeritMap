import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { useCurrentIdentity } from '../../profile/useCurrentIdentity';
import { Avatar } from '../common/Avatar';

interface HeaderProps {
  onToggleMobileMenu: () => void;
  onOpenCopilot: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleMobileMenu,
  onOpenCopilot
}) => {
  const location = useLocation();
  const identity = useCurrentIdentity();

  const getBreadcrumbs = () => {
    const path = location.pathname;

    if (path === '/dashboard') {
      return [{ label: 'Overview', to: '/dashboard' }];
    }
    if (path === '/positions') {
      return [{ label: 'Positions', to: '/positions' }];
    }
    if (path === '/positions/new') {
      return [
        { label: 'Positions', to: '/positions' },
        { label: 'Create Position', to: '/positions/new' }
      ];
    }
    if (path.startsWith('/positions/') && path.endsWith('/edit')) {
      return [
        { label: 'Positions', to: '/positions' },
        { label: 'Edit Position', to: path }
      ];
    }
    if (path.startsWith('/positions/')) {
      return [
        { label: 'Positions', to: '/positions' },
        { label: 'Position Details', to: path }
      ];
    }
    if (path === '/candidates') {
      return [{ label: 'Candidates', to: '/candidates' }];
    }
    if (path === '/candidates/new') {
      return [
        { label: 'Candidates', to: '/candidates' },
        { label: 'Add Candidate', to: '/candidates/new' }
      ];
    }
    if (path === '/candidates/compare') {
      return [
        { label: 'Candidates', to: '/candidates' },
        { label: 'Candidate Comparison Matrix', to: '/candidates/compare' }
      ];
    }
    if (path.startsWith('/candidates/')) {
      return [
        { label: 'Candidates', to: '/candidates' },
        { label: 'Candidate Dossier & AI Evaluation', to: path }
      ];
    }
    if (path === '/interviews') {
      return [{ label: 'Interviews', to: '/interviews' }];
    }
    if (path === '/settings') {
      return [{ label: 'Settings', to: '/settings' }];
    }

    return [{ label: 'Overview', to: '/dashboard' }];
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <header className="app-header">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={onToggleMobileMenu}
          aria-label="Toggle Navigation Menu"
        >
          <Menu size={20} />
        </button>

        <nav className="header-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/dashboard" className="breadcrumb-root">Workspace</Link>
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={crumb.to || idx}>
              <ChevronRight size={14} className="breadcrumb-separator" />
              {idx === breadcrumbs.length - 1 ? (
                <span className="breadcrumb-current">{crumb.label}</span>
              ) : (
                <Link to={crumb.to} className="breadcrumb-root">{crumb.label}</Link>
              )}
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* Right: Search, Copilot, Notifications, Profile */}
      <div className="header-right">
        {/* Global Search Bar */}
        <div className="header-search-wrapper">
          <Search size={16} className="search-icon-left" />
          <input
            type="text"
            className="header-search-input"
            placeholder="Search candidates, roles..."
            aria-label="Search candidates and positions"
          />
          <kbd className="search-shortcut-badge">⌘K</kbd>
        </div>

        {/* AI Copilot Action Button */}
        <button
          type="button"
          className="header-copilot-btn"
          onClick={onOpenCopilot}
          title="Open MeritMap AI Copilot"
        >
          <Sparkles size={16} />
          <span className="header-copilot-text">Copilot</span>
        </button>

        {/* Notifications Icon Button */}
        <button
          type="button"
          className="header-icon-btn"
          title="Notifications (3 unread)"
          aria-label="Notifications"
        >
          <Bell size={18} />
          <span className="notification-badge-dot" />
        </button>

        {/* User Profile Avatar */}
        <div style={{ marginLeft: '4px' }}>
          <Avatar key={identity.avatarUrl ?? 'none'} src={identity.avatarUrl ?? undefined} name={identity.displayName} size="md" />
        </div>
      </div>
    </header>
  );
};
