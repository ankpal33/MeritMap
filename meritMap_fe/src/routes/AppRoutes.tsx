import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../layouts/AppLayout';
import { DashboardPage } from '../pages/Dashboard/DashboardPage';
import { PositionsPage } from '../pages/Positions/PositionsPage';
import { CreatePositionWizard } from '../pages/Positions/CreatePositionWizard';
import { PositionDetailPage } from '../pages/Positions/PositionDetailPage';
import { CandidatesPage } from '../pages/Candidates/CandidatesPage';
import { AddCandidatePage } from '../pages/Candidates/AddCandidatePage';
import { CandidateDetailPage } from '../pages/Candidates/CandidateDetailPage';
import { CandidateComparisonPage } from '../pages/Candidates/CandidateComparisonPage';
import { InvitationsPage } from '../pages/Candidates/InvitationsPage';
import { InterviewsPage } from '../pages/Interviews/InterviewsPage';
import { InterviewDetailPage } from '../pages/Interviews/InterviewDetailPage';
import { InterviewerWorkspacePage } from '../pages/Interviews/InterviewerWorkspacePage';
import { AnalyticsPage } from '../pages/Analytics/AnalyticsPage';
import { CopilotPage } from '../pages/Copilot/CopilotPage';
import { SettingsPage } from '../pages/Settings/SettingsPage';

// Candidate Self-Service Portal
import { CandidatePortalLayout } from '../layouts/CandidatePortalLayout';
import { CandidatePortalWelcomePage } from '../pages/Portal/CandidatePortalWelcomePage';
import { CandidatePortalProfilePage } from '../pages/Portal/CandidatePortalProfilePage';
import { CandidatePortalExperiencePage } from '../pages/Portal/CandidatePortalExperiencePage';
import { CandidatePortalProjectsPage } from '../pages/Portal/CandidatePortalProjectsPage';
import { CandidatePortalSkillsPage } from '../pages/Portal/CandidatePortalSkillsPage';
import { CandidatePortalQuestionsPage } from '../pages/Portal/CandidatePortalQuestionsPage';
import { CandidatePortalReviewPage } from '../pages/Portal/CandidatePortalReviewPage';
import { CandidatePortalSuccessPage } from '../pages/Portal/CandidatePortalSuccessPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Recruiter / Enterprise Workspace Layout */}
      <Route element={<AppLayout />}>
        {/* Default route redirect to /dashboard */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Core application routes */}
        <Route path="/dashboard" element={<DashboardPage />} />
        
        {/* Position Management Routes */}
        <Route path="/positions" element={<PositionsPage />} />
        <Route path="/positions/new" element={<CreatePositionWizard />} />
        <Route path="/positions/:id" element={<PositionDetailPage />} />
        <Route path="/positions/:id/edit" element={<CreatePositionWizard />} />

        {/* Candidate Management Routes */}
        <Route path="/candidates" element={<CandidatesPage />} />
        <Route path="/candidates/new" element={<AddCandidatePage />} />
        <Route path="/candidates/compare" element={<CandidateComparisonPage />} />
        <Route path="/candidates/:id" element={<CandidateDetailPage />} />
        <Route path="/invitations" element={<InvitationsPage />} />

        {/* Interview Management Routes (Phase 6) */}
        <Route path="/interviews" element={<InterviewsPage />} />
        <Route path="/interviews/:id" element={<InterviewDetailPage />} />
        <Route path="/interviews/:id/scorecard" element={<InterviewerWorkspacePage />} />

        {/* Phase 7 Analytics & Dedicated Copilot Routes */}
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/copilot" element={<CopilotPage />} />

        {/* Configuration Routes */}
        <Route path="/settings" element={<SettingsPage />} />

        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>

      {/* Candidate Self-Service Portal Layout (No Sidebar/Header) */}
      <Route path="/candidate-portal/:invitationId" element={<CandidatePortalLayout />}>
        <Route index element={<Navigate to="welcome" replace />} />
        <Route path="welcome" element={<CandidatePortalWelcomePage />} />
        <Route path="profile" element={<CandidatePortalProfilePage />} />
        <Route path="experience" element={<CandidatePortalExperiencePage />} />
        <Route path="projects" element={<CandidatePortalProjectsPage />} />
        <Route path="skills" element={<CandidatePortalSkillsPage />} />
        <Route path="questions" element={<CandidatePortalQuestionsPage />} />
        <Route path="review" element={<CandidatePortalReviewPage />} />
        <Route path="success" element={<CandidatePortalSuccessPage />} />
      </Route>
    </Routes>
  );
};
