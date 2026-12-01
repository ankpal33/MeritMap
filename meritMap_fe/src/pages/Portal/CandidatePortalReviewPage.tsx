import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  FileCheck2,
  Lock,
  ArrowRight,
  ArrowLeft,
  Edit3,
  AlertTriangle,
  User,
  Briefcase,
  Layers,
  Code,
  GraduationCap,
  MessageSquare,
  ShieldCheck
} from 'lucide-react';
import { candidatePortalService } from '../../services/portal/candidatePortalService';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { positionsService } from '../../services/positionsService';
import { CandidateProfileSubmission, Position } from '../../types';
import { Button } from '../../components/common/Button';

export const CandidatePortalReviewPage: React.FC = () => {
  const { invitationId } = useParams<{ invitationId: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState<CandidateProfileSubmission | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!invitationId) return;
    const inv = candidateInvitationService.getInvitationById(invitationId);
    if (!inv) return;
    const pos = positionsService.getPositionById(inv.positionId);
    if (!pos) return;

    setPosition(pos);
    const sub = candidatePortalService.getOrCreateSubmission(inv, pos);
    setSubmission(sub);
  }, [invitationId]);

  const handleSubmit = async () => {
    if (!submission) return;

    // Validate core fields
    if (!submission.personalDetails.fullName || !submission.personalDetails.email) {
      setErrorMsg('Please complete all required personal details (Name and Email).');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      candidatePortalService.submitProfile(submission);
      navigate(`/candidate-portal/${invitationId}/success`);
    } catch (err: any) {
      console.error('Submission failed:', err);
      setErrorMsg(err.message || 'Failed to submit candidate profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!submission || !position) return null;

  return (
    <div className="portal-step-page-container">
      {/* Header */}
      <div className="portal-page-header">
        <div>
          <span className="step-count-pill">Step 6 of 6 — Final Review</span>
          <h2 className="portal-page-title">Review & Submit Your Profile</h2>
          <p className="portal-page-subtitle">
            Please verify all details before submitting your candidate portfolio to <strong>{position.title}</strong>.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="portal-error-banner">
          <AlertTriangle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Privacy Guarantee Banner */}
      <div className="portal-privacy-guarantee-card">
        <Lock size={18} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div>
          <strong>Privacy-First Verification:</strong>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#065f46' }}>
            Original uploaded CV files are permanently deleted after text parsing. Only your structured data and verified responses are submitted.
          </p>
        </div>
      </div>

      {/* Review Sections */}
      <div className="portal-review-sections">
        {/* Section 1: Personal Details */}
        <div className="portal-review-card">
          <div className="review-card-header">
            <div className="review-card-title-wrap">
              <User size={16} color="#6366f1" />
              <h4>Personal & Professional Information</h4>
            </div>
            <button
              type="button"
              className="review-edit-shortcut-btn"
              onClick={() => navigate(`/candidate-portal/${invitationId}/profile`)}
            >
              <Edit3 size={13} />
              <span>Edit</span>
            </button>
          </div>

          <div className="review-details-grid">
            <div>
              <span className="review-label">Full Name:</span>
              <span className="review-val">{submission.personalDetails.fullName}</span>
            </div>
            <div>
              <span className="review-label">Email Address:</span>
              <span className="review-val">{submission.personalDetails.email}</span>
            </div>
            <div>
              <span className="review-label">Phone:</span>
              <span className="review-val">{submission.personalDetails.phone || '—'}</span>
            </div>
            <div>
              <span className="review-label">Location:</span>
              <span className="review-val">{submission.personalDetails.location || '—'}</span>
            </div>
            <div>
              <span className="review-label">Designation:</span>
              <span className="review-val">{submission.personalDetails.currentDesignation || '—'}</span>
            </div>
            <div>
              <span className="review-label">Total Experience:</span>
              <span className="review-val">{submission.personalDetails.totalExperience} years</span>
            </div>
          </div>

          {submission.personalDetails.professionalSummary && (
            <div style={{ marginTop: '0.875rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
              <span className="review-label">Professional Summary:</span>
              <p style={{ fontSize: '13px', color: '#334155', lineHeight: 1.5, margin: '4px 0 0' }}>
                {submission.personalDetails.professionalSummary}
              </p>
            </div>
          )}
        </div>

        {/* Section 2: Experience */}
        <div className="portal-review-card">
          <div className="review-card-header">
            <div className="review-card-title-wrap">
              <Briefcase size={16} color="#6366f1" />
              <h4>Work History ({submission.experiences?.length || 0} Roles)</h4>
            </div>
            <button
              type="button"
              className="review-edit-shortcut-btn"
              onClick={() => navigate(`/candidate-portal/${invitationId}/experience`)}
            >
              <Edit3 size={13} />
              <span>Edit</span>
            </button>
          </div>

          <div className="review-list-items">
            {submission.experiences?.map((exp) => (
              <div key={exp.id} className="review-sub-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <strong style={{ fontSize: '13.5px', color: '#0f172a' }}>{exp.designation}</strong>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    {exp.startDate} - {exp.isCurrent ? 'Present' : exp.endDate}
                  </span>
                </div>
                <div style={{ fontSize: '12.5px', color: '#6366f1', fontWeight: 500 }}>
                  {exp.company} {exp.location ? `• ${exp.location}` : ''}
                </div>
                {exp.responsibilities && exp.responsibilities.length > 0 && (
                  <ul style={{ paddingLeft: '1.25rem', fontSize: '12px', color: '#475569', marginTop: '4px', marginBottom: 0 }}>
                    {exp.responsibilities.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Projects */}
        <div className="portal-review-card">
          <div className="review-card-header">
            <div className="review-card-title-wrap">
              <Layers size={16} color="#6366f1" />
              <h4>Flagship Projects ({submission.projects?.length || 0})</h4>
            </div>
            <button
              type="button"
              className="review-edit-shortcut-btn"
              onClick={() => navigate(`/candidate-portal/${invitationId}/projects`)}
            >
              <Edit3 size={13} />
              <span>Edit</span>
            </button>
          </div>

          <div className="review-list-items">
            {submission.projects && submission.projects.length > 0 ? (
              submission.projects.map((proj) => (
                <div key={proj.id} className="review-sub-item">
                  <div style={{ fontWeight: 600, fontSize: '13.5px', color: '#0f172a' }}>{proj.name}</div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>Role: {proj.role}</div>
                  <p style={{ fontSize: '12.5px', color: '#334155', margin: '4px 0 0' }}>{proj.description}</p>
                </div>
              ))
            ) : (
              <span style={{ fontSize: '12.5px', color: '#94a3b8', fontStyle: 'italic' }}>
                No projects added.
              </span>
            )}
          </div>
        </div>

        {/* Section 4: Skills & Education */}
        <div className="portal-review-card">
          <div className="review-card-header">
            <div className="review-card-title-wrap">
              <Code size={16} color="#6366f1" />
              <h4>Skills & Education Credentials</h4>
            </div>
            <button
              type="button"
              className="review-edit-shortcut-btn"
              onClick={() => navigate(`/candidate-portal/${invitationId}/skills`)}
            >
              <Edit3 size={13} />
              <span>Edit</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.875rem' }}>
            {submission.skills?.map((sk) => (
              <span key={sk.id} className="review-skill-chip">
                <strong>{sk.name}</strong>
                {sk.yearsOfExperience && ` (${sk.yearsOfExperience} yrs)`}
              </span>
            ))}
          </div>

          {submission.education && submission.education.length > 0 && (
            <div style={{ paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
              <span className="review-label" style={{ marginBottom: '6px' }}>Education:</span>
              {submission.education.map((edu) => (
                <div key={edu.id} style={{ fontSize: '12.5px', color: '#334155', marginBottom: '4px' }}>
                  <strong>{edu.qualification}</strong> in {edu.specialization || 'General Studies'} • {edu.institution} ({edu.graduationYear})
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 5: Position Questionnaire Responses */}
        <div className="portal-review-card">
          <div className="review-card-header">
            <div className="review-card-title-wrap">
              <MessageSquare size={16} color="#6366f1" />
              <h4>Role-Specific Question Responses ({submission.questionResponses?.length || 0})</h4>
            </div>
            <button
              type="button"
              className="review-edit-shortcut-btn"
              onClick={() => navigate(`/candidate-portal/${invitationId}/questions`)}
            >
              <Edit3 size={13} />
              <span>Edit</span>
            </button>
          </div>

          <div className="review-list-items">
            {submission.questionResponses && submission.questionResponses.length > 0 ? (
              submission.questionResponses.map((qr) => (
                <div key={qr.questionId} className="review-sub-item">
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>
                    {qr.questionText}
                  </div>
                  {qr.criterionName && (
                    <div style={{ fontSize: '11px', color: '#6366f1', margin: '2px 0 4px' }}>
                      Evaluation Dimension: {qr.criterionName}
                    </div>
                  )}
                  <div style={{ fontSize: '12.5px', color: '#334155', background: '#fafbfc', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #e2e8f0', whiteSpace: 'pre-wrap' }}>
                    {qr.answer || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>No answer provided.</span>}
                  </div>
                </div>
              ))
            ) : (
              <span style={{ fontSize: '12.5px', color: '#94a3b8', fontStyle: 'italic' }}>
                No questions answered.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Submission Actions */}
      <div className="portal-wizard-nav" style={{ marginTop: '2rem' }}>
        <Button
          variant="secondary"
          size="md"
          type="button"
          onClick={() => navigate(`/candidate-portal/${invitationId}/questions`)}
        >
          <ArrowLeft size={14} />
          <span>Back to Questions</span>
        </Button>

        {submission.status === 'Submitted' ? (
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate(`/candidate-portal/${invitationId}/success`)}
            style={{ minWidth: '220px' }}
          >
            <CheckCircle2 size={16} />
            <span>Profile Already Submitted</span>
          </Button>
        ) : (
          <Button
            variant="primary"
            size="lg"
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{ minWidth: '220px' }}
          >
            <CheckCircle2 size={16} />
            <span>{isSubmitting ? 'Submitting Profile...' : 'Submit Profile to Hiring Team'}</span>
          </Button>
        )}
      </div>
    </div>
  );
};
