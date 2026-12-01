import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Lock,
  Layers,
  Edit3
} from 'lucide-react';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { candidatePortalService } from '../../services/portal/candidatePortalService';
import { positionsService } from '../../services/positionsService';
import { candidatesService } from '../../services/candidatesService';
import { Button } from '../../components/common/Button';

export const CandidatePortalWelcomePage: React.FC = () => {
  const { invitationId } = useParams<{ invitationId: string }>();
  const navigate = useNavigate();

  const [invitation, setInvitation] = useState(
    invitationId ? candidateInvitationService.getInvitationById(invitationId) : null
  );
  const [position, setPosition] = useState(
    invitation ? positionsService.getPositionById(invitation.positionId) : null
  );

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [extractionResult, setExtractionResult] = useState<{
    profile: any;
    discarded: boolean;
    discardedAt: string;
    filename: string;
  } | null>(null);

  useEffect(() => {
    if (!invitationId) return;
    const inv = candidateInvitationService.getInvitationById(invitationId);
    if (inv) {
      setInvitation(inv);
      candidateInvitationService.updateStatus(invitationId, 'Viewed');
      const pos = positionsService.getPositionById(inv.positionId);
      setPosition(pos || null);
    }
  }, [invitationId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !invitation || !position) return;
    const file = e.target.files[0];

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx' && ext !== 'txt') {
      setUploadError('Please select a valid PDF, DOCX, or TXT document.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      // Process temporary CV in-memory and immediately discard binary
      const result = await candidatePortalService.processTemporaryCV(file, invitation);

      // Create or update submission draft with extracted profile
      const candidate = candidatesService.getCandidateById(invitation.candidateId);
      const submission = candidatePortalService.getOrCreateSubmission(invitation, position, candidate);

      // Populate submission with extracted profile
      const extProf = result.extractedProfile;
      submission.onboardingMethod = 'cv_upload';
      submission.cvDiscarded = true;
      submission.cvDiscardedAt = result.discardedAt;

      if (extProf.summary) {
        submission.personalDetails.professionalSummary = extProf.summary;
        submission.provenanceMap.professionalSummary = {
          fieldKey: 'professionalSummary',
          source: 'cv_extracted',
          currentValue: extProf.summary,
          lastUpdated: new Date().toISOString(),
          reviewStatus: 'Pending'
        };
      }

      if (extProf.experiences && extProf.experiences.length > 0) {
        submission.experiences = extProf.experiences.map((exp: any, i: number) => ({
          id: `sub_exp_${i}_${Date.now()}`,
          company: exp.company,
          designation: exp.designation,
          startDate: exp.startDate,
          endDate: exp.endDate,
          isCurrent: exp.isCurrent || false,
          location: exp.location,
          responsibilities: exp.responsibilities || [],
          achievements: exp.achievements || [],
          technologies: [],
          provenance: 'cv_extracted',
          reviewStatus: 'Pending'
        }));
      }

      if (extProf.skills && extProf.skills.length > 0) {
        submission.skills = extProf.skills.map((sk: any, i: number) => ({
          id: `sub_sk_${i}_${Date.now()}`,
          name: sk.name,
          category: sk.category || 'Technical',
          isSelfReported: true,
          provenance: 'cv_extracted',
          reviewStatus: 'Pending'
        }));
      }

      candidatePortalService.saveDraft(submission);

      setExtractionResult({
        profile: extProf,
        discarded: true,
        discardedAt: result.discardedAt,
        filename: file.name
      });
    } catch (err: any) {
      console.error('Extraction error:', err);
      setUploadError(err.message || 'Failed to extract text from document. You can retry or build profile manually.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleStartManual = () => {
    if (!invitation || !position) return;
    const candidate = candidatesService.getCandidateById(invitation.candidateId);
    const submission = candidatePortalService.getOrCreateSubmission(invitation, position, candidate);
    submission.onboardingMethod = 'manual_entry';
    candidatePortalService.saveDraft(submission);

    navigate(`/candidate-portal/${invitation.id}/profile`);
  };

  const handleContinueAfterUpload = () => {
    if (!invitation) return;
    navigate(`/candidate-portal/${invitation.id}/profile`);
  };

  if (!invitation) {
    return (
      <div className="portal-welcome-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
        <AlertCircle size={36} color="#ef4444" style={{ margin: '0 auto 12px' }} />
        <h2>Invalid Invitation Link</h2>
        <p style={{ color: '#64748b', fontSize: '14px', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
          This candidate portal link is invalid or does not exist. Please check the URL or contact your recruiter.
        </p>
        <Button variant="secondary" onClick={() => navigate('/dashboard')}>
          Return to MeritMap
        </Button>
      </div>
    );
  }

  const isExpired = new Date(invitation.expiresAt).getTime() < Date.now();
  const isRevoked = invitation.status === 'Revoked';
  const isSubmitted = invitation.status === 'Submitted';

  if (isRevoked) {
    return (
      <div className="portal-welcome-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
        <AlertCircle size={36} color="#ef4444" style={{ margin: '0 auto 12px' }} />
        <h2>Invitation Revoked</h2>
        <p style={{ color: '#64748b', fontSize: '14px', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
          This candidate portal access link has been revoked by the hiring team. Please contact your recruiter if you believe this is in error.
        </p>
        <Button variant="secondary" onClick={() => navigate('/dashboard')}>
          Return to MeritMap
        </Button>
      </div>
    );
  }

  if (isExpired) {
    return (
      <div className="portal-welcome-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
        <AlertCircle size={36} color="#f59e0b" style={{ margin: '0 auto 12px' }} />
        <h2>Invitation Expired</h2>
        <p style={{ color: '#64748b', fontSize: '14px', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
          This candidate portal invitation expired on {new Date(invitation.expiresAt).toLocaleDateString()}. Please request a fresh invitation from your hiring contact.
        </p>
        <Button variant="secondary" onClick={() => navigate('/dashboard')}>
          Return to MeritMap
        </Button>
      </div>
    );
  }

  if (isSubmitted && !extractionResult) {
    return (
      <div className="portal-welcome-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
        <CheckCircle2 size={40} color="#10b981" style={{ margin: '0 auto 12px' }} />
        <h2>Profile Already Submitted</h2>
        <p style={{ color: '#64748b', fontSize: '14px', maxWidth: '440px', margin: '0 auto 1.5rem' }}>
          You have already completed and submitted your candidate profile for <strong>{invitation.positionTitle}</strong> on {invitation.submittedAt ? new Date(invitation.submittedAt).toLocaleDateString() : 'a previous session'}.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
          <Button variant="secondary" onClick={() => navigate('/dashboard')}>
            Return to MeritMap
          </Button>
          <Button variant="primary" onClick={() => navigate(`/candidate-portal/${invitation.id}/review`)}>
            <span>View Submitted Profile</span>
            <ArrowRight size={14} />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="portal-welcome-container">
      {/* Welcome Hero Banner */}
      <div className="portal-welcome-hero">
        <div className="portal-hero-badge">
          <Sparkles size={14} />
          <span>{position?.title || 'Open Position'} Evaluation</span>
        </div>
        <h1 className="portal-hero-title">Let's build your professional profile.</h1>
        <p className="portal-hero-subtitle">
          Share your experience and skills so the hiring team at <strong>{position?.department || 'MeritMap Enterprise'}</strong> can understand what you bring to this role.
        </p>

        {invitation.customMessage && (
          <div className="portal-invitation-note">
            <span className="note-author">Message from Hiring Team:</span>
            <p className="note-text">"{invitation.customMessage}"</p>
          </div>
        )}
      </div>

      {/* Two Onboarding Paths Grid */}
      <div className="portal-dual-paths-grid">
        {/* OPTION A: UPLOAD CV */}
        <div className={`portal-path-card ${extractionResult ? 'is-success-card' : ''}`}>
          <div className="path-card-header">
            <div className="path-icon-wrapper cv-icon-wrap">
              <UploadCloud size={24} />
            </div>
            <div>
              <span className="path-tag">Fastest (2 Minutes)</span>
              <h3 className="path-title">Option A: Upload your CV</h3>
            </div>
          </div>

          <p className="path-desc">
            Upload your existing PDF or DOCX resume. MeritMap will automatically extract your work history and competencies so you only need to review and confirm.
          </p>

          {/* Privacy Notice Box */}
          <div className="portal-privacy-notice-box">
            <Lock size={15} color="#6366f1" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div className="privacy-notice-text">
              <strong>Temporary CV Processing Policy:</strong> Your CV will be used to extract your professional information. The original document will be discarded after successful extraction. Your structured profile will remain available for you to review and edit.
            </div>
          </div>

          {extractionResult ? (
            <div className="portal-extraction-success-strip">
              <div className="success-strip-header">
                <CheckCircle2 size={18} color="#10b981" />
                <div>
                  <strong>Successfully Extracted & Discarded</strong>
                  <div style={{ fontSize: '12px', color: '#047857' }}>
                    Extracted from {extractionResult.filename}. Original binary file deleted at {new Date(extractionResult.discardedAt).toLocaleTimeString()}.
                  </div>
                </div>
              </div>

              <div className="extracted-quick-stats">
                <span>{extractionResult.profile.experiences?.length || 0} Experiences</span>
                <span>•</span>
                <span>{extractionResult.profile.skills?.length || 0} Competencies</span>
              </div>

              <Button
                variant="primary"
                size="md"
                onClick={handleContinueAfterUpload}
                style={{ width: '100%', marginTop: '0.75rem' }}
              >
                <span>Review Extracted Profile</span>
                <ArrowRight size={15} />
              </Button>
            </div>
          ) : (
            <div className="portal-upload-dropzone">
              {isUploading ? (
                <div className="portal-uploading-state">
                  <div className="typing-dot" style={{ width: '8px', height: '8px' }} />
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#6366f1' }}>
                    Extracting structured credentials in-memory...
                  </span>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>
                    Original file binary will be safely discarded immediately upon completion.
                  </span>
                </div>
              ) : (
                <label className="upload-dropzone-inner">
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    style={{ display: 'none' }}
                    onChange={handleFileUpload}
                  />
                  <FileText size={28} color="#6366f1" style={{ margin: '0 auto 8px' }} />
                  <span className="dropzone-callout">Click to select PDF or DOCX</span>
                  <span className="dropzone-sub">Max file size 10MB • Temporary In-Memory Extraction</span>
                </label>
              )}

              {uploadError && (
                <div className="portal-error-msg">
                  <AlertCircle size={14} />
                  <span>{uploadError}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* OPTION B: BUILD PROFILE MANUALLY */}
        <div className="portal-path-card">
          <div className="path-card-header">
            <div className="path-icon-wrapper manual-icon-wrap">
              <Edit3 size={24} />
            </div>
            <div>
              <span className="path-tag tag-manual">No Resume Needed</span>
              <h3 className="path-title">Option B: Build your profile</h3>
            </div>
          </div>

          <p className="path-desc">
            No resume file on hand? Complete our guided step-by-step forms to share your past roles, notable projects, technical skills, and achievements directly.
          </p>

          <div className="manual-highlights-list">
            <div className="highlight-item">
              <CheckCircle2 size={14} color="#10b981" />
              <span>Step-by-step role and project builder</span>
            </div>
            <div className="highlight-item">
              <CheckCircle2 size={14} color="#10b981" />
              <span>Self-reported skills with usage context</span>
            </div>
            <div className="highlight-item">
              <CheckCircle2 size={14} color="#10b981" />
              <span>Save draft and resume anytime in Demo Mode</span>
            </div>
          </div>

          <div style={{ marginTop: 'auto', paddingTop: '1.25rem' }}>
            <Button
              variant="secondary"
              size="md"
              onClick={handleStartManual}
              style={{ width: '100%' }}
            >
              <span>Build Profile Step-by-Step</span>
              <ArrowRight size={15} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
