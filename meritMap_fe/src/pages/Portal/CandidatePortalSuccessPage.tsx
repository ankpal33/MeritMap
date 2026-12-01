import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, ArrowRight, Home, Sparkles, Lock } from 'lucide-react';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { Button } from '../../components/common/Button';

export const CandidatePortalSuccessPage: React.FC = () => {
  const { invitationId } = useParams<{ invitationId: string }>();
  const navigate = useNavigate();

  const invitation = invitationId ? candidateInvitationService.getInvitationById(invitationId) : null;

  return (
    <div className="portal-success-card">
      <div className="success-badge-large">
        <CheckCircle2 size={48} color="#10b981" />
      </div>

      <h1 className="success-title">Profile Successfully Submitted!</h1>
      <p className="success-subtitle">
        Thank you for submitting your candidate profile for{' '}
        <strong>{invitation?.positionTitle || 'the open position'}</strong>. The hiring team has been notified and will review your verified credentials and question responses.
      </p>

      {/* Confirmation & Privacy Box */}
      <div className="success-confirmation-box">
        <div className="confirmation-row">
          <span className="conf-label">Submission Timestamp:</span>
          <span className="conf-val">{new Date().toLocaleString()}</span>
        </div>
        <div className="confirmation-row">
          <span className="conf-label">Privacy Status:</span>
          <span className="conf-val" style={{ color: '#047857', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Lock size={12} />
            <span>CV Binary Discarded • Structured Data Preserved</span>
          </span>
        </div>
        <div className="confirmation-row">
          <span className="conf-label">Reference ID:</span>
          <span className="conf-val" style={{ fontFamily: 'var(--font-family-mono)' }}>
            {invitation?.id || 'SUB-2025-05'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '2rem' }}>
        <Button variant="secondary" size="md" onClick={() => navigate('/dashboard')}>
          <Home size={14} />
          <span>MeritMap Workspace</span>
        </Button>

        <Button
          variant="primary"
          size="md"
          onClick={() => navigate(`/candidate-portal/${invitationId}/review`)}
        >
          <span>View Submitted Profile</span>
          <ArrowRight size={14} />
        </Button>
      </div>
    </div>
  );
};
