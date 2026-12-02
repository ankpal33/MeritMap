import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../layouts/AppLayout';
import { PositionsPage } from '../pages/Positions/PositionsPage';
import { CreatePositionWizard } from '../pages/Positions/CreatePositionWizard';
import { PositionDetailPage } from '../pages/Positions/PositionDetailPage';
import { SettingsPage } from '../pages/Settings/SettingsPage';
import { HiringUnavailablePage } from '../pages/Unavailable/HiringUnavailablePage';
import { CandidatePortalUnavailablePage } from '../pages/Unavailable/CandidatePortalUnavailablePage';

// Authentication
import { RequireAuth } from '../auth/RequireAuth';
import { PublicOnly } from '../auth/PublicOnly';
import { HiringScopeRoute } from '../auth/HiringScopeGate';
import { SettingsAccessRoute } from '../auth/SettingsAccessRoute';
import { LoginPage } from '../pages/Auth/LoginPage';
import { SignupPage } from '../pages/Auth/SignupPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public auth routes: signed-in users are redirected into the app */}
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>

      {/* Recruiter / Enterprise Workspace Layout (requires a signed-in user) */}
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          {/* Default route redirect to /dashboard */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/*
            Phase 0 containment: every hiring screen is replaced by an "unavailable" state until
            the organization-scoped backend exists. Paths are kept so routing and links keep
            working; none of the legacy hiring pages (or their local-storage services) is mounted.
            The whole group sits behind HiringScopeGate: it renders only for a resolved
            user + organization scope, after in-memory hiring state has been reset.
          */}
          <Route element={<HiringScopeRoute />}>
            <Route path="/dashboard" element={<HiringUnavailablePage title="Overview" />} />

            <Route path="/positions" element={<PositionsPage />} />
            <Route path="/positions/new" element={<CreatePositionWizard />} />
            <Route path="/positions/:id" element={<PositionDetailPage />} />
            <Route path="/positions/:id/edit" element={<CreatePositionWizard />} />

            <Route path="/candidates" element={<HiringUnavailablePage title="Candidates" />} />
            <Route path="/candidates/new" element={<HiringUnavailablePage title="Candidates" />} />
            <Route path="/candidates/compare" element={<HiringUnavailablePage title="Candidates" />} />
            <Route path="/candidates/:id" element={<HiringUnavailablePage title="Candidates" />} />
            <Route path="/invitations" element={<HiringUnavailablePage title="Portal Invites" />} />

            <Route path="/interviews" element={<HiringUnavailablePage title="Interviews" />} />
            <Route path="/interviews/:id" element={<HiringUnavailablePage title="Interviews" />} />
            <Route path="/interviews/:id/scorecard" element={<HiringUnavailablePage title="Interviews" />} />

            <Route path="/analytics" element={<HiringUnavailablePage title="Analytics" />} />
            <Route path="/copilot" element={<HiringUnavailablePage title="AI Copilot" />} />
          </Route>

          {/*
            Settings holds no hiring data, so it is NOT behind the hiring scope gate: it stays
            reachable when the organization list fails to load, once auth and the profile request
            have finished. SettingsAccessRoute enforces that.
          */}
          <Route element={<SettingsAccessRoute />}>
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>

      {/*
        Phase 0 containment: the candidate portal is disabled for every link. It stays off until
        Phase 4 adds server-issued, hashed, expiring invitation tokens. The page reads nothing
        from the URL, so it responds identically for any invitation id.
      */}
      <Route path="/candidate-portal/*" element={<CandidatePortalUnavailablePage />} />
    </Routes>
  );
};
