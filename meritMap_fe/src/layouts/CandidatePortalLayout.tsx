import React from 'react';
import { Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Sparkles, ShieldCheck, CheckCircle2, ChevronRight, Lock } from 'lucide-react';
import { candidateInvitationService } from '../services/portal/candidateInvitationService';

export const CandidatePortalLayout: React.FC = () => {
  const { invitationId } = useParams<{ invitationId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const invitation = invitationId ? candidateInvitationService.getInvitationById(invitationId) : null;

  // Compute active step based on path
  const getStepIndex = () => {
    const p = location.pathname;
    if (p.endsWith('/review')) return 6;
    if (p.endsWith('/questions')) return 5;
    if (p.endsWith('/skills')) return 4;
    if (p.endsWith('/projects')) return 3;
    if (p.endsWith('/experience')) return 2;
    if (p.endsWith('/profile')) return 1;
    return 0; // welcome / start
  };

  const currentStep = getStepIndex();

  const STEPS = [
    { title: 'Start', path: '' },
    { title: 'Profile', path: '/profile' },
    { title: 'Experience', path: '/experience' },
    { title: 'Projects', path: '/projects' },
    { title: 'Skills', path: '/skills' },
    { title: 'Questions', path: '/questions' },
    { title: 'Review', path: '/review' }
  ];

  return (
    <div className="candidate-portal-root">
      {/* Top Header */}
      <header className="candidate-portal-header">
        <div className="portal-header-container">
          {/* Logo & Brand */}
          <div className="portal-brand-group">
            <div className="portal-logo-icon">
              <Sparkles size={18} color="#ffffff" />
            </div>
            <div>
              <span className="portal-brand-name">MeritMap</span>
              <span className="portal-badge-demo">Candidate Portal</span>
            </div>
          </div>

          {/* Target Position Info */}
          {invitation && (
            <div className="portal-position-pill">
              <span className="pill-label">Application:</span>
              <strong className="pill-title">{invitation.positionTitle}</strong>
              <span className="pill-dept">({invitation.positionDepartment})</span>
            </div>
          )}

          {/* Privacy Security Tag */}
          <div className="portal-security-tag">
            <ShieldCheck size={14} color="#10b981" />
            <span>Privacy-First: Temporary CV Processing</span>
          </div>
        </div>

        {/* Progress Step Bar (only when in active wizard) */}
        {currentStep > 0 && currentStep <= 6 && invitationId && (
          <div className="portal-step-bar-container">
            <div className="portal-step-bar">
              {STEPS.slice(1).map((step, idx) => {
                const stepNum = idx + 1;
                const isCompleted = currentStep > stepNum;
                const isActive = currentStep === stepNum;

                return (
                  <button
                    key={step.title}
                    type="button"
                    className={`portal-step-item ${isActive ? 'is-active' : ''} ${
                      isCompleted ? 'is-completed' : ''
                    }`}
                    onClick={() => {
                      if (isCompleted || isActive) {
                        navigate(`/candidate-portal/${invitationId}${step.path}`);
                      }
                    }}
                    disabled={!isCompleted && !isActive}
                  >
                    <div className="step-circle">
                      {isCompleted ? <CheckCircle2 size={13} /> : stepNum}
                    </div>
                    <span className="step-title">{step.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Viewport */}
      <main className="candidate-portal-main">
        <div className="portal-content-wrapper">
          <Outlet />
        </div>
      </main>

      {/* Footer */}
      <footer className="candidate-portal-footer">
        <div className="portal-footer-container">
          <div className="portal-footer-privacy">
            <Lock size={12} color="#64748b" />
            <span>
              Your data is processed strictly for candidate evaluation with <em>{invitation?.positionTitle || 'the hiring team'}</em>. Original CV binaries are deleted upon structured extraction.
            </span>
          </div>
          <div className="portal-footer-copy">
            © {new Date().getFullYear()} MeritMap Enterprise SaaS • Demo Mode
          </div>
        </div>
      </footer>
    </div>
  );
};
