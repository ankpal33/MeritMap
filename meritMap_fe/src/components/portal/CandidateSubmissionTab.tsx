import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Mail,
  User,
  Briefcase,
  Layers,
  Code,
  MessageSquare,
  Lock,
  ExternalLink,
  ShieldCheck,
  Check,
  Send,
  Plus
} from 'lucide-react';
import {
  Candidate,
  Position,
  CandidateProfileSubmission,
  CandidateInvitation,
  CandidateSubmissionReview
} from '../../types';
import { candidateSubmissionService } from '../../services/portal/candidateSubmissionService';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { candidatePortalService } from '../../services/portal/candidatePortalService';
import { Button } from '../common/Button';
import { InviteCandidateModal } from './InviteCandidateModal';

interface CandidateSubmissionTabProps {
  candidate: Candidate;
  position: Position | null;
  positions: Position[];
  onCandidateUpdated: () => void;
}

export const CandidateSubmissionTab: React.FC<CandidateSubmissionTabProps> = ({
  candidate,
  position,
  positions,
  onCandidateUpdated
}) => {
  const [submission, setSubmission] = useState<CandidateProfileSubmission | null>(null);
  const [invitations, setInvitations] = useState<CandidateInvitation[]>([]);
  const [review, setReview] = useState<CandidateSubmissionReview | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadData = () => {
    const sub = candidateSubmissionService.getSubmissionForCandidate(candidate.id);
    setSubmission(sub);
    const invs = candidateInvitationService.getInvitationsByCandidateId(candidate.id);
    setInvitations(invs);
    if (sub) {
      setReview(candidateSubmissionService.getReviewForSubmission(sub.id));
    }
  };

  useEffect(() => {
    loadData();
  }, [candidate.id]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleAcceptField = (fieldKey: string) => {
    if (!submission) return;
    const updated = candidateSubmissionService.acceptFieldCorrection(
      submission.id,
      fieldKey,
      'Accepted during recruiter calibration review'
    );
    if (updated) {
      setSubmission({ ...updated });
      onCandidateUpdated();
      showToast(`Accepted candidate-provided update for "${fieldKey}".`);
    }
  };

  const handleRejectField = (fieldKey: string) => {
    if (!submission) return;
    const updated = candidateSubmissionService.rejectFieldCorrection(
      submission.id,
      fieldKey,
      'Maintained baseline CV record'
    );
    if (updated) {
      setSubmission({ ...updated });
      showToast(`Rejected candidate update for "${fieldKey}".`);
    }
  };

  const handleCompleteReview = () => {
    if (!submission) return;
    const notes = reviewNotes.trim() || 'Candidate profile reviewed and verified by recruiter.';
    const newReview = candidateSubmissionService.completeSubmissionReview(submission.id, notes);
    setReview(newReview);
    loadData();
    onCandidateUpdated();
    showToast('Candidate submission review completed.');
  };

  const latestInvite = invitations[0];

  return (
    <div className="candidate-submission-tab-container">
      {/* Toast */}
      {toastMsg && (
        <div className="portal-toast">
          <Check size={15} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Invitation & Submission Status Banner */}
      <div className="submission-status-banner-card">
        <div className="status-banner-left">
          <div className="status-icon-box">
            <Mail size={20} color="#6366f1" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Candidate Portal Invitation & Submission
              </h3>
              {latestInvite ? (
                <span className={`invite-status-pill status-${latestInvite.status.toLowerCase().replace(/\s+/g, '-')}`}>
                  {latestInvite.status}
                </span>
              ) : (
                <span className="invite-status-pill status-uninvited">Not Invited</span>
              )}
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', margin: '3px 0 0' }}>
              {latestInvite
                ? `Invited on ${new Date(latestInvite.invitedAt).toLocaleDateString()} for ${latestInvite.positionTitle}`
                : 'Send an invitation link to allow the candidate to self-serve their credentials and role questions.'}
            </p>
          </div>
        </div>

        <div className="status-banner-actions">
          {latestInvite ? (
            <>
              <a
                href={latestInvite.portalUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <ExternalLink size={13} />
                <span>Open Candidate View</span>
              </a>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => candidateInvitationService.resendInvitation(latestInvite.id)}
              >
                <span>Resend Link</span>
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="sm"
              icon={<Send size={13} />}
              onClick={() => setIsInviteModalOpen(true)}
            >
              Invite Candidate
            </Button>
          )}
        </div>
      </div>

      {/* CV Privacy Safeguard Indicator */}
      {submission && (
        <div className="portal-privacy-guarantee-card" style={{ margin: '1.25rem 0' }}>
          <Lock size={16} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div style={{ fontSize: '12px', color: '#065f46', lineHeight: 1.45 }}>
            <strong>Privacy Guarantee:</strong> Onboarding completed via{' '}
            <em>{submission.onboardingMethod === 'cv_upload' ? 'Temporary CV Upload' : 'Manual Entry'}</em>. Original CV binary was safely discarded at {new Date(submission.cvDiscardedAt || submission.createdAt).toLocaleTimeString()}.
          </div>
        </div>
      )}

      {/* SUBMISSION CONTENT */}
      {submission ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Section A: Field-by-Field Provenance & Changes */}
          <div className="card">
            <div className="card-header">
              <div className="card-title-group">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <User size={16} color="#6366f1" />
                  <span>Personal Details & Provenance Calibration</span>
                </h3>
                <p className="card-subtitle">
                  Compare candidate-provided updates against initial CV extraction
                </p>
              </div>
            </div>

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Current Candidate Value</th>
                    <th>Source Provenance</th>
                    <th>Review Decision</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(submission.provenanceMap).map(([fieldKey, prov]) => (
                    <tr key={fieldKey}>
                      <td>
                        <strong style={{ fontSize: '12.5px', color: '#334155', textTransform: 'capitalize' }}>
                          {fieldKey.replace(/([A-Z])/g, ' $1')}
                        </strong>
                      </td>
                      <td>
                        <div style={{ fontSize: '13px', color: '#0f172a', maxWidth: '360px', wordBreak: 'break-word' }}>
                          {String(prov.currentValue || '—')}
                        </div>
                      </td>
                      <td>
                        <span className={`provenance-tag prov-${prov.source}`}>
                          {prov.source.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={`review-decision-tag decision-${prov.reviewStatus.toLowerCase()}`}>
                          {prov.reviewStatus}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            className="review-mini-btn accept"
                            title="Accept update and sync into profile"
                            onClick={() => handleAcceptField(fieldKey)}
                          >
                            <Check size={12} />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            className="review-mini-btn reject"
                            title="Reject candidate-provided edit"
                            onClick={() => handleRejectField(fieldKey)}
                          >
                            <XCircle size={12} />
                            <span>Reject</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section B: Candidate Projects */}
          {submission.projects && submission.projects.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Layers size={16} color="#6366f1" />
                  <span>Candidate Flagship Projects ({submission.projects.length})</span>
                </h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {submission.projects.map((proj) => (
                  <div key={proj.id} style={{ padding: '0.875rem 1rem', background: '#fafbfc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <strong style={{ fontSize: '14px', color: '#0f172a' }}>{proj.name}</strong>
                      <span className="provenance-tag">Candidate-Provided</span>
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#6366f1', marginTop: '2px' }}>Role: {proj.role}</div>
                    <p style={{ fontSize: '13px', color: '#334155', margin: '6px 0 0', lineHeight: 1.5 }}>{proj.description}</p>
                    {proj.outcomes && (
                      <div style={{ fontSize: '12px', color: '#047857', marginTop: '4px' }}>
                        <strong>Outcome:</strong> {proj.outcomes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section C: Self-Reported Skills with Context */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Code size={16} color="#6366f1" />
                <span>Self-Reported Skills & Usage Context ({submission.skills.length})</span>
              </h3>
            </div>
            <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' }}>
              {submission.skills.map((sk) => (
                <div key={sk.id} style={{ padding: '0.75rem 0.875rem', background: '#fafbfc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '13px', color: '#0f172a' }}>{sk.name}</strong>
                    {sk.yearsOfExperience && (
                      <span style={{ fontSize: '11px', color: '#64748b' }}>{sk.yearsOfExperience} yrs</span>
                    )}
                  </div>
                  {sk.contextWhereUsed && (
                    <div style={{ fontSize: '11.5px', color: '#475569', marginTop: '4px', fontStyle: 'italic' }}>
                      "{sk.contextWhereUsed}"
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px', fontSize: '10px', color: '#94a3b8' }}>
                    <span>{sk.category}</span>
                    <span>{sk.isSelfReported ? 'Self-Reported' : 'Extracted'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section D: Position Questionnaire Responses */}
          {submission.questionResponses && submission.questionResponses.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MessageSquare size={16} color="#6366f1" />
                  <span>Candidate Role Question Responses ({submission.questionResponses.length})</span>
                </h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {submission.questionResponses.map((qr) => (
                  <div key={qr.questionId} style={{ padding: '1rem', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0f172a' }}>
                      {qr.questionText}
                    </div>
                    {qr.criterionName && (
                      <div style={{ fontSize: '11px', color: '#6366f1', margin: '2px 0 6px' }}>
                        Evaluates Rubric Dimension: <strong>{qr.criterionName}</strong>
                      </div>
                    )}
                    <div style={{ fontSize: '13px', color: '#334155', background: '#f8fafc', padding: '0.75rem', borderRadius: '6px', border: '1px solid #e2e8f0', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                      {qr.answer || <span style={{ color: '#94a3b8' }}>No response provided.</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section E: Complete Review Calibration Action */}
          <div className="card" style={{ background: '#f8fafc', border: '1px solid #cbd5e1' }}>
            <div className="card-body" style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="#6366f1" />
                <h4 style={{ fontSize: '14.5px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                  Recruiter Review & Calibration Sign-Off
                </h4>
              </div>

              {review ? (
                <div style={{ padding: '0.75rem 1rem', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '6px', fontSize: '12.5px', color: '#065f46' }}>
                  <strong>Reviewed by {review.reviewedBy} on {new Date(review.reviewedAt).toLocaleDateString()}</strong>: "{review.overallNotes}"
                </div>
              ) : (
                <>
                  <textarea
                    className="form-textarea"
                    rows={2}
                    placeholder="Enter overall calibration notes on candidate submission..."
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                  />

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button variant="primary" size="md" onClick={handleCompleteReview}>
                      <CheckCircle2 size={15} />
                      <span>Mark Submission as Calibrated & Verified</span>
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="portal-empty-card" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
          <Clock size={36} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
          <h4>Awaiting Candidate Submission</h4>
          <p style={{ color: '#64748b', fontSize: '13px', maxWidth: '420px', margin: '0 auto 1rem' }}>
            {latestInvite
              ? `Invitation was sent to ${latestInvite.candidateEmail}. The candidate has not yet submitted their self-service profile.`
              : 'Invite this candidate to complete their self-service profile and position questionnaire.'}
          </p>
          {!latestInvite && (
            <Button variant="primary" size="sm" onClick={() => setIsInviteModalOpen(true)}>
              <Mail size={13} />
              <span>Create Invitation Link</span>
            </Button>
          )}
        </div>
      )}

      {/* Invite Modal */}
      <InviteCandidateModal
        isOpen={isInviteModalOpen}
        candidate={candidate}
        positions={positions}
        onClose={() => setIsInviteModalOpen(false)}
        onInvitationCreated={() => {
          setIsInviteModalOpen(false);
          loadData();
          showToast('Invitation created.');
        }}
      />
    </div>
  );
};
