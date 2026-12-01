import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Building2,
  Briefcase,
  CheckCircle2,
  ShieldCheck,
  Globe,
  FileText,
  UserCheck,
  ChevronDown,
  Trash2,
  ArrowRightLeft,
  Share2
} from 'lucide-react';
import { Candidate, ApplicationStatus, VerificationStatus, Position } from '../../types';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { CandidateStatusBadge, VerificationStatusBadge, CVProcessingStatusBadge } from './CandidateStatusBadge';
import { ConfirmationModal } from '../common/ConfirmationModal';

interface CandidateProfileHeaderProps {
  candidate: Candidate;
  positions: Position[];
  onStatusChange: (status: ApplicationStatus) => void;
  onVerificationChange: (status: VerificationStatus) => void;
  onMovePosition: (newPosId: string) => void;
  onDelete: () => void;
}

const ALL_STATUSES: ApplicationStatus[] = [
  'New',
  'CV Review',
  'Shortlisted',
  'Interviewing',
  'Decision Pending',
  'Selected',
  'Rejected',
  'Withdrawn'
];

export const CandidateProfileHeader: React.FC<CandidateProfileHeaderProps> = ({
  candidate,
  positions,
  onStatusChange,
  onVerificationChange,
  onMovePosition,
  onDelete
}) => {
  const navigate = useNavigate();
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [selectedNewPosId, setSelectedNewPosId] = useState(candidate.positionId);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'reject' | 'withdraw' | 'delete' | null;
  }>({
    isOpen: false,
    type: null
  });

  const handleSelectStatus = (targetStatus: ApplicationStatus) => {
    setStatusMenuOpen(false);
    if (targetStatus === 'Rejected') {
      setConfirmModal({ isOpen: true, type: 'reject' });
    } else if (targetStatus === 'Withdrawn') {
      setConfirmModal({ isOpen: true, type: 'withdraw' });
    } else {
      onStatusChange(targetStatus);
    }
  };

  const handleConfirmAction = () => {
    if (confirmModal.type === 'reject') {
      onStatusChange('Rejected');
    } else if (confirmModal.type === 'withdraw') {
      onStatusChange('Withdrawn');
    } else if (confirmModal.type === 'delete') {
      onDelete();
    }
    setConfirmModal({ isOpen: false, type: null });
  };

  const handleConfirmReassign = () => {
    if (selectedNewPosId && selectedNewPosId !== candidate.positionId) {
      onMovePosition(selectedNewPosId);
      setReassignModalOpen(false);
    }
  };

  return (
    <div className="card candidate-profile-banner">
      <div className="card-body" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Top Line: Back & Action buttons */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            type="button"
            className="criteria-btn-action"
            onClick={() => navigate('/candidates')}
            title="Back to Candidate Directory"
          >
            <ArrowLeft size={18} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {/* Reassign Position Button */}
            <Button
              variant="secondary"
              size="sm"
              icon={<ArrowRightLeft size={13} />}
              onClick={() => setReassignModalOpen(true)}
              title="Move to another open position"
            >
              Reassign Role
            </Button>

            {/* Quick Status Dropdown */}
            <div style={{ position: 'relative' }}>
              <Button
                variant="primary"
                size="sm"
                icon={<ChevronDown size={14} />}
                iconPosition="right"
                onClick={() => setStatusMenuOpen(!statusMenuOpen)}
              >
                <span>Status: {candidate.applicationStatus}</span>
              </Button>

              {statusMenuOpen && (
                <div className="status-dropdown-menu">
                  <div style={{ padding: '4px 8px', fontSize: '11px', color: '#94a3b8', fontWeight: 700 }}>
                    MOVE APPLICATION STAGE
                  </div>
                  {ALL_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`status-dropdown-item ${candidate.applicationStatus === st ? 'active' : ''}`}
                      onClick={() => handleSelectStatus(st)}
                    >
                      <CandidateStatusBadge status={st} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Verification Toggle */}
            {candidate.verificationStatus !== 'Verified' ? (
              <Button
                variant="secondary"
                size="sm"
                icon={<CheckCircle2 size={14} color="#10b981" />}
                onClick={() => onVerificationChange('Verified')}
                title="Confirm and verify extracted candidate portfolio"
              >
                Verify Dossier
              </Button>
            ) : (
              <span className="badge badge-success" style={{ padding: '0.35rem 0.65rem' }}>
                <ShieldCheck size={14} />
                <span>Verified Dossier</span>
              </span>
            )}

            {/* Delete button */}
            <button
              type="button"
              className="criteria-btn-action delete"
              onClick={() => setConfirmModal({ isOpen: true, type: 'delete' })}
              title="Delete candidate"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Candidate Identity Section */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <Avatar src={candidate.avatar} name={candidate.fullName} size="lg" className="avatar-xl" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
                  {candidate.fullName}
                </h1>
                <CandidateStatusBadge status={candidate.applicationStatus} />
                <VerificationStatusBadge status={candidate.verificationStatus} />
              </div>

              <div style={{ fontSize: '14px', fontWeight: 500, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>{candidate.designation}</span>
                {candidate.currentCompany && (
                  <>
                    <span>at</span>
                    <strong style={{ color: '#0f172a' }}>{candidate.currentCompany}</strong>
                  </>
                )}
                <span>•</span>
                <span style={{ color: '#6366f1', fontWeight: 600 }}>{candidate.totalExperience} Years Exp</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.375rem', fontSize: '13px', color: '#64748b', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Briefcase size={14} color="#6366f1" />
                  <span>Role: <strong>{candidate.positionTitle}</strong> ({candidate.positionDepartment})</span>
                </div>
                <span>•</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={14} color="#94a3b8" />
                  <span>{candidate.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Details Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', fontSize: '12.5px', color: '#475569', minWidth: '220px' }}>
            <a href={`mailto:${candidate.email}`} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#475569' }}>
              <Mail size={13} color="#94a3b8" />
              <span>{candidate.email}</span>
            </a>
            {candidate.phone && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Phone size={13} color="#94a3b8" />
                <span>{candidate.phone}</span>
              </div>
            )}
            {candidate.linkedInUrl && (
              <a href={candidate.linkedInUrl} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#6366f1' }}>
                <Share2 size={13} />
                <span>LinkedIn Profile</span>
              </a>
            )}
            {candidate.portfolioUrl && (
              <a href={candidate.portfolioUrl} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#6366f1' }}>
                <Globe size={13} />
                <span>Portfolio / GitHub</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Reassign Position Modal */}
      <ConfirmationModal
        isOpen={reassignModalOpen}
        title="Reassign Candidate Position"
        description={`Select a new position for ${candidate.fullName}. Their evaluation criteria evidence will be re-mapped to the new role rubric.`}
        confirmLabel="Confirm Reassignment"
        onConfirm={handleConfirmReassign}
        onCancel={() => setReassignModalOpen(false)}
      >
        <div style={{ padding: '0 1.5rem 1rem' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '6px' }}>
            Target Open Position
          </label>
          <select
            className="form-select"
            value={selectedNewPosId}
            onChange={(e) => setSelectedNewPosId(e.target.value)}
          >
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.department})
              </option>
            ))}
          </select>
        </div>
      </ConfirmationModal>

      {/* Confirmation Modals for Rejection & Deletion */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen && confirmModal.type === 'reject'}
        title="Reject Candidate Application?"
        description={`Are you sure you want to mark ${candidate.fullName} as Rejected for the position "${candidate.positionTitle}"? This will be recorded in the candidate activity history.`}
        confirmLabel="Confirm Rejection"
        variant="danger"
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmModal({ isOpen: false, type: null })}
      />

      <ConfirmationModal
        isOpen={confirmModal.isOpen && confirmModal.type === 'withdraw'}
        title="Withdraw Candidate Application?"
        description={`Mark ${candidate.fullName}'s application as Withdrawn by candidate?`}
        confirmLabel="Confirm Withdrawal"
        variant="warning"
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmModal({ isOpen: false, type: null })}
      />

      <ConfirmationModal
        isOpen={confirmModal.isOpen && confirmModal.type === 'delete'}
        title="Delete Candidate Record?"
        description={`This will permanently remove ${candidate.fullName}'s profile and associated CV documents.`}
        confirmLabel="Delete Permanently"
        variant="danger"
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmModal({ isOpen: false, type: null })}
      />
    </div>
  );
};
