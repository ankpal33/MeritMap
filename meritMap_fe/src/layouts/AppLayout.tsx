import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/navigation/Sidebar';
import { Header } from '../components/navigation/Header';

export const AppLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem('meritmap_sidebar_collapsed');
    return saved ? JSON.parse(saved) : false;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  // Phase 0: the Copilot drawer is disabled; its entry points open the (unavailable) Copilot page.
  const openCopilot = () => navigate('/copilot');

  // Close mobile sidebar on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleToggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('meritmap_sidebar_collapsed', JSON.stringify(next));
      return next;
    });
  };

  return (
    <div className="app-layout">
      {/* Navigation Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenCopilot={openCopilot}
      />

      {/* Main App Container */}
      <div
        className={`app-main-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}
      >
        <Header
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
          onOpenCopilot={openCopilot}
        />

        <main className="app-content-container">
          <Outlet context={{ onOpenCopilot: openCopilot }} />
        </main>
      </div>
    </div>
  );
};
