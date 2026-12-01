import React, { useState } from 'react';
import { Mail, Copy, Check, ExternalLink, X, Send, Sparkles, Lock, Clock } from 'lucide-react';
import { Candidate, Position, CandidateInvitation } from '../../types';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { Button } from '../common/Button';

interface InviteCandidateModalProps {
  isOpen: boolean;
  candidate: Candidate;
  positions: Position[];
  onClose: () => void;
  onInvitationCreated?: (invitation: CandidateInvitation) => void;
}

export const InviteCandidateModal: React.FC<InviteCandidateModalProps> = ({
  isOpen,
  candidate,
  positions,
  onClose,
  onInvitationCreated
}) => {
  const [selectedPosId, setSelectedPosId] = useState(candidate.positionId || positions[0]?.id || '');
  const [customMsg, setCustomMsg] = useState(
    `Hi ${candidate.fullName}, please complete your self-service profile to help our hiring team calibrate your technical competencies and experience.`
  );
  const [expiryDays, setExpiryDays] = useState(30);
  const [createdInvitation, setCreatedInvitation] = useState<CandidateInvitation | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerateInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const newInv = candidateInvitationService.createInvitation({
      candidateId: candidate.id,
      positionId: selectedPosId,
      customMessage: customMsg,
      expiresInDays: expiryDays,
      createdBy: 'Alex Rivera (Lead Recruiter)'
    });

    setCreatedInvitation(newInv);
    if (onInvitationCreated) onInvitationCreated(newInv);
  };

  const handleCopyLink = () => {
    if (!createdInvitation) return;
    const fullUrl = `${window.location.origin}${createdInvitation.portalUrl}`;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenDemoPortal = () => {
    if (!createdInvitation) return;
    window.open(createdInvitation.portalUrl, '_blank');
  };

  return (
    <div className="modal-backdrop-overlay" onClick={onClose}>
      <div
        className="modal-dialog-panel"
        style={{ maxWidth: '580px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-dialog-header">
          <div className="modal-icon-wrapper">
            <Mail size={20} color="#6366f1" />
          </div>
          <div className="modal-header-texts">
            <h3 className="modal-dialog-title">Invite Candidate to Self-Service Portal</h3>
            <p className="modal-dialog-desc">
              Generate a candidate portal link for {candidate.fullName}.
            </p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {createdInvitation ? (
          <div className="modal-dialog-body" style={{ padding: '0 1.5rem 1.5rem' }}>
            <div className="portal-success-invite-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Sparkles size={18} color="#10b981" />
                <strong style={{ fontSize: '14px', color: '#047857' }}>
                  Candidate Portal Link Generated
                </strong>
              </div>
              <p style={{ fontSize: '12.5px', color: '#065f46', margin: '0 0 12px', lineHeight: 1.45 }}>
                Invitation created for <strong>{createdInvitation.candidateName}</strong> ({createdInvitation.positionTitle}). In Demo Mode, you can copy the link or test the candidate experience directly.
              </p>

              {/* Portal URL box */}
              <div className="invite-url-copy-box">
                <input
                  type="text"
                  readOnly
                  className="form-input"
                  style={{ fontSize: '12px', fontFamily: 'var(--font-family-mono)' }}
                  value={`${window.location.origin}${createdInvitation.portalUrl}`}
                />
                <Button variant="secondary" size="sm" onClick={handleCopyLink}>
                  {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </Button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #d1fae5', fontSize: '11.5px', color: '#047857' }}>
                <span>Expires: {new Date(createdInvitation.expiresAt).toLocaleDateString()}</span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleOpenDemoPortal}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <ExternalLink size={12} />
                  <span>Open Portal in Demo Mode</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleGenerateInvite}>
            <div className="modal-dialog-body" style={{ padding: '0 1.5rem 1.25rem' }}>
              <div className="form-field-group" style={{ marginBottom: '1rem' }}>
                <label className="form-field-label">Target Open Position *</label>
                <select
                  className="form-select"
                  value={selectedPosId}
                  onChange={(e) => setSelectedPosId(e.target.value)}
                >
                  {positions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field-group" style={{ marginBottom: '1rem' }}>
                <label className="form-field-label">Personalized Invitation Note</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={customMsg}
                  onChange={(e) => setCustomMsg(e.target.value)}
                />
              </div>

              <div className="form-grid-2">
                <div className="form-field-group">
                  <label className="form-field-label">Link Expiration</label>
                  <select
                    className="form-select"
                    value={expiryDays}
                    onChange={(e) => setExpiryDays(parseInt(e.target.value))}
                  >
                    <option value={14}>14 Days</option>
                    <option value={30}>30 Days (Recommended)</option>
                    <option value={60}>60 Days</option>
                  </select>
                </div>

                <div className="form-field-group" style={{ justifyContent: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#64748b', marginTop: '1.25rem' }}>
                    <Lock size={12} color="#10b981" />
                    <span>Demo Mode link simulator</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-dialog-footer">
              <Button variant="secondary" size="md" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" size="md" type="submit">
                <Send size={14} />
                <span>Create & Copy Portal Link</span>
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
