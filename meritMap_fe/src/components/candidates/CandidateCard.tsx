import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Building2, MapPin, Briefcase, Mail, Phone, Calendar } from 'lucide-react';
import { Candidate, ApplicationStatus } from '../../types';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { CandidateStatusBadge, CVProcessingStatusBadge, VerificationStatusBadge } from './CandidateStatusBadge';

interface CandidateCardProps {
  candidate: Candidate;
  onStatusChange?: (id: string, status: ApplicationStatus) => void;
  onMoveRole?: (candidate: Candidate) => void;
}

export const CandidateCard: React.FC<CandidateCardProps> = ({
  candidate,
  onStatusChange,
  onMoveRole
}) => {
  const navigate = useNavigate();

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Recent';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="card candidate-grid-card">
      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
        {/* Top Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Avatar src={candidate.avatar} name={candidate.fullName} size="lg" />
            <div>
              <h3
                style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', cursor: 'pointer' }}
                onClick={() => navigate(`/candidates/${candidate.id}`)}
              >
                {candidate.fullName}
              </h3>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {candidate.designation || 'Software Engineer'}
              </div>
            </div>
          </div>
          <CandidateStatusBadge status={candidate.applicationStatus} />
        </div>

        {/* Company & Experience */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', fontSize: '12.5px', color: '#475569' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Building2 size={14} color="#94a3b8" />
            <span>{candidate.currentCompany || 'Not specified'}</span>
            <span>•</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{candidate.totalExperience} yrs exp</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Briefcase size={14} color="#6366f1" />
            <span style={{ fontWeight: 600, color: '#4338ca' }}>{candidate.positionTitle || 'Target Role'}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MapPin size={14} color="#94a3b8" />
            <span>{candidate.location}</span>
          </div>
        </div>

        {/* Extracted Skills Preview */}
        {candidate.extractedProfile?.skills && candidate.extractedProfile.skills.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
            {candidate.extractedProfile.skills.slice(0, 4).map((sk) => (
              <span key={sk.id || sk.name} className="skill-chip" style={{ fontSize: '11px', padding: '1px 6px' }}>
                {sk.name}
              </span>
            ))}
            {candidate.extractedProfile.skills.length > 4 && (
              <span style={{ fontSize: '11px', color: '#94a3b8', alignSelf: 'center' }}>
                +{candidate.extractedProfile.skills.length - 4} more
              </span>
            )}
          </div>
        )}

        {/* Verification and CV status */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
          <CVProcessingStatusBadge status={candidate.cvProcessingStatus} />
          <VerificationStatusBadge status={candidate.verificationStatus} />
        </div>
      </div>

      {/* Card Footer */}
      <div
        className="card-footer"
        style={{
          padding: '0.625rem 1.25rem',
          background: '#fafbfc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <span style={{ fontSize: '11.5px', color: '#94a3b8' }}>
          Added {formatDate(candidate.createdAt)}
        </span>
        <Button
          variant="secondary"
          size="sm"
          icon={<Eye size={13} />}
          onClick={() => navigate(`/candidates/${candidate.id}`)}
        >
          View Dossier
        </Button>
      </div>
    </div>
  );
};
