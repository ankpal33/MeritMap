import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileText,
  Briefcase,
  GraduationCap,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Layers,
  FileCheck2,
  Clock,
  Activity,
  History,
  Sparkles,
  Users
} from 'lucide-react';
import {
  Candidate,
  Position,
  ApplicationStatus,
  VerificationStatus,
  CandidateExperience,
  CandidateSkill,
  CandidateEducation,
  CandidateActivity
} from '../../types';
import { candidatesService } from '../../services/candidatesService';
import { positionsService } from '../../services/positionsService';
import { cvParserService } from '../../services/cvParserService';
import { documentStorageService } from '../../services/documentStorageService';
import { Button } from '../../components/common/Button';
import { CandidateProfileHeader } from '../../components/candidates/CandidateProfileHeader';
import { CandidateExperienceView } from '../../components/candidates/CandidateExperience';
import { CandidateSkillsView } from '../../components/candidates/CandidateSkills';
import { CandidateEvidenceView } from '../../components/candidates/CandidateEvidence';
import { CVDocumentViewer } from '../../components/candidates/CVDocumentViewer';
import { ExtractionReview } from '../../components/candidates/ExtractionReview';
import { CandidateEvaluationWorkspace } from '../../components/ai/CandidateEvaluationWorkspace';
import { CandidateSubmissionTab } from '../../components/portal/CandidateSubmissionTab';
import { CandidateInterviewsTab } from '../../components/interviews/CandidateInterviewsTab';
import { RecruiterDecisionModal } from '../../components/decisionIntelligence/RecruiterDecisionModal';

export const CandidateDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [allPositions, setAllPositions] = useState<Position[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'ai_evaluation' | 'interviews' | 'submission' | 'experience' | 'skills' | 'evaluation' | 'documents' | 'review'>('ai_evaluation');
  const [activities, setActivities] = useState<CandidateActivity[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showDecisionModal, setShowDecisionModal] = useState(false);

  const loadCandidateData = () => {
    if (!id) return;
    const found = candidatesService.getCandidateById(id);
    if (found) {
      setCandidate(found);
      const positions = positionsService.getPositions();
      setAllPositions(positions);
      const pos = positions.find((p) => p.id === found.positionId);
      setPosition(pos || null);
      setActivities(candidatesService.getCandidateActivities(id));
    } else {
      navigate('/candidates');
    }
  };

  useEffect(() => {
    loadCandidateData();
  }, [id]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  if (!candidate) {
    return (
      <div className="page-container">
        <div className="placeholder-card">
          <p>Loading candidate portfolio...</p>
        </div>
      </div>
    );
  }

  // Handlers
  const handleStatusChange = (newStatus: ApplicationStatus) => {
    const updated = candidatesService.updateApplicationStatus(candidate.id, newStatus);
    if (updated) {
      setCandidate(updated);
      setActivities(candidatesService.getCandidateActivities(candidate.id));
      showToast(`Candidate status transitioned to "${newStatus}".`);
    }
  };

  const handleVerificationChange = (newStatus: VerificationStatus) => {
    const updated = candidatesService.updateVerificationStatus(candidate.id, newStatus);
    if (updated) {
      setCandidate(updated);
      setActivities(candidatesService.getCandidateActivities(candidate.id));
      showToast('Candidate portfolio marked as Verified.');
    }
  };

  const handleMovePosition = (newPosId: string) => {
    const updated = candidatesService.moveCandidatePosition(candidate.id, newPosId);
    if (updated) {
      setCandidate(updated);
      const newPos = positionsService.getPositionById(newPosId);
      setPosition(newPos || null);
      setActivities(candidatesService.getCandidateActivities(candidate.id));
      showToast(`Candidate moved to "${newPos?.title || 'New Role'}".`);
    }
  };

  const handleDeleteCandidate = async () => {
    await candidatesService.deleteCandidate(candidate.id);
    navigate('/candidates');
  };

  const handleUpdateExperiences = (updatedExps: CandidateExperience[]) => {
    const updatedProfile = {
      ...candidate.extractedProfile,
      experiences: updatedExps
    };
    const updated = candidatesService.updateCandidate(candidate.id, {
      extractedProfile: updatedProfile
    });
    if (updated) {
      setCandidate(updated);
      showToast('Updated employment records.');
    }
  };

  const handleUpdateSkills = (updatedSkills: CandidateSkill[]) => {
    const updatedProfile = {
      ...candidate.extractedProfile,
      skills: updatedSkills
    };
    const updated = candidatesService.updateCandidate(candidate.id, {
      extractedProfile: updatedProfile
    });
    if (updated) {
      setCandidate(updated);
      showToast('Updated skills catalog.');
    }
  };

  const handleUpdateEducation = (updatedEdu: CandidateEducation[]) => {
    const updatedProfile = {
      ...candidate.extractedProfile,
      education: updatedEdu
    };
    const updated = candidatesService.updateCandidate(candidate.id, {
      extractedProfile: updatedProfile
    });
    if (updated) {
      setCandidate(updated);
      showToast('Updated education credentials.');
    }
  };

  const handleUpdateCertifications = (certs: string[]) => {
    const updatedProfile = {
      ...candidate.extractedProfile,
      certifications: certs
    };
    const updated = candidatesService.updateCandidate(candidate.id, {
      extractedProfile: updatedProfile
    });
    if (updated) {
      setCandidate(updated);
      showToast('Updated certifications.');
    }
  };

  const handleUpdateEvidence = (evidenceId: string, updates: any) => {
    candidatesService.updateSingleEvidence(candidate.id, evidenceId, updates);
    showToast('Updated criterion evaluation calibration.');
  };

  const handleReplaceDocument = async (file: File) => {
    const { text, errors } = await cvParserService.extractTextFromFile(file);
    const parsed = cvParserService.parseStructuredProfile(text, file.name);

    const docId = `doc_${Date.now()}`;
    await documentStorageService.saveDocument({
      id: docId,
      candidateId: candidate.id,
      filename: file.name,
      fileType: file.name.split('.').pop() || 'pdf',
      fileSize: file.size,
      fileBlob: file,
      extractedText: text,
      uploadedAt: new Date().toISOString()
    });

    const updated = candidatesService.updateCandidate(candidate.id, {
      cvDocumentId: docId,
      cvProcessingStatus: errors.length > 0 && !text ? 'Failed' : 'Completed',
      verificationStatus: 'Unverified',
      extractedProfile: parsed.parsedProfile.profile
    });

    if (updated) {
      setCandidate(updated);
      showToast('Document replaced and re-extracted successfully.');
    }
  };

  const handleConfirmVerification = (updatedFields: Partial<Candidate>) => {
    const updated = candidatesService.updateCandidate(candidate.id, {
      ...updatedFields,
      verificationStatus: 'Verified'
    });
    if (updated) {
      setCandidate(updated);
      candidatesService.addCandidateActivity({
        candidateId: candidate.id,
        action: 'Dossier Verified',
        description: 'Recruiter reviewed and confirmed extracted candidate portfolio.',
        actorName: 'Alex Morgan'
      });
      setActivities(candidatesService.getCandidateActivities(candidate.id));
      showToast('Candidate portfolio calibrated & verified.');
      setActiveTab('overview');
    }
  };

  const evidences = candidatesService.getCandidateEvidences(candidate.id);

  return (
    <div className="page-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="page-toast-notification">
          <CheckCircle2 size={16} color="#10b981" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Profile Header Dossier Banner */}
      <CandidateProfileHeader
        candidate={candidate}
        positions={allPositions}
        onStatusChange={handleStatusChange}
        onVerificationChange={handleVerificationChange}
        onMovePosition={handleMovePosition}
        onDelete={handleDeleteCandidate}
      />

      {/* Recruiter Decision Quick Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={16} className="text-indigo-600" />
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-slate-800)' }}>
            Hiring Intelligence & Decision Calibration
          </span>
        </div>
        <button
          className="button button-primary button-sm"
          onClick={() => setShowDecisionModal(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ShieldCheck size={14} />
          <span>Decision Prep Packet</span>
        </button>
      </div>

      {/* Tabs Bar */}
      <div style={{ borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '1.25rem', overflowX: 'auto' }}>
        {[
          { key: 'ai_evaluation', label: 'AI Evaluation Workspace', isAi: true },
          { key: 'interviews', label: 'Interviews' },
          { key: 'overview', label: 'Overview' },
          { key: 'submission', label: 'Candidate Submission' },
          { key: 'experience', label: `Experience (${candidate.extractedProfile?.experiences?.length || 0})` },
          { key: 'skills', label: `Skills & Education (${candidate.extractedProfile?.skills?.length || 0})` },
          { key: 'evaluation', label: `Criteria Evidence (${evidences.length})` },
          { key: 'documents', label: 'Document & Raw Text' },
          { key: 'review', label: 'Verify Extraction' }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as any)}
            className={`btn btn-subtle ${activeTab === tab.key ? 'active' : ''}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '0.75rem 0.25rem',
              borderRadius: 0,
              fontWeight: activeTab === tab.key ? 600 : 500,
              color: activeTab === tab.key ? '#6366f1' : '#64748b',
              borderBottom: activeTab === tab.key ? '2px solid #6366f1' : '2px solid transparent',
              marginBottom: '-1px',
              whiteSpace: 'nowrap'
            }}
          >
            {tab.isAi && <Sparkles size={14} color={activeTab === tab.key ? '#6366f1' : '#a855f7'} />}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* =========================================================================
          TAB 0: AI EVALUATION WORKSPACE
          ========================================================================= */}
      {activeTab === 'ai_evaluation' && (
        <CandidateEvaluationWorkspace
          candidate={candidate}
          position={position}
          onCandidateUpdated={loadCandidateData}
          onOpenCompare={() => navigate(`/candidates/compare?positionId=${position?.id || ''}&selected=${candidate.id}`)}
        />
      )}

      {/* =========================================================================
          TAB: INTERVIEWS
          ========================================================================= */}
      {activeTab === 'interviews' && (
        <CandidateInterviewsTab
          candidate={candidate}
          position={position}
          onRefreshCandidate={loadCandidateData}
        />
      )}

      {/* Recruiter Decision Prep Modal */}
      {showDecisionModal && candidate && (
        <RecruiterDecisionModal
          candidateId={candidate.id}
          onClose={() => setShowDecisionModal(false)}
          onDecisionSaved={(dec) => {
            showToast(`Hiring decision recorded: ${(dec.decisionOutcome || dec.decision || 'Recorded').replace(/_/g, ' ')}`);
            loadCandidateData();
          }}
        />
      )}

      {/* =========================================================================
          TAB: CANDIDATE PORTAL SUBMISSION
          ========================================================================= */}
      {activeTab === 'submission' && (
        <CandidateSubmissionTab
          candidate={candidate}
          position={position}
          positions={allPositions}
          onCandidateUpdated={loadCandidateData}
        />
      )}

      {/* =========================================================================
          TAB 1: OVERVIEW
          ========================================================================= */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
          {/* Left Column: Summary, Key Highlights, Skills & Recent Position */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Executive Profile Summary */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Candidate Executive Summary</h3>
              </div>
              <div className="card-body">
                <p style={{ color: '#334155', lineHeight: 1.6, fontSize: '14px' }}>
                  {candidate.extractedProfile?.summary || candidate.additionalNotes || 'No summary text provided.'}
                </p>
              </div>
            </div>

            {/* Core Competencies Quick View */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Extracted Skills Highlights</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {(candidate.extractedProfile?.skills || []).map((sk) => (
                  <span key={sk.id} className="skill-chip">
                    {sk.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Most Recent Role Highlight */}
            {candidate.extractedProfile?.experiences && candidate.extractedProfile.experiences.length > 0 && (
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Current / Most Recent Role</h3>
                </div>
                <div className="card-body">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>
                      {candidate.extractedProfile.experiences[0].designation}
                    </div>
                    <div style={{ fontSize: '13.5px', color: '#6366f1', fontWeight: 600 }}>
                      {candidate.extractedProfile.experiences[0].company} • {candidate.extractedProfile.experiences[0].startDate} - {candidate.extractedProfile.experiences[0].endDate || 'Present'}
                    </div>
                    <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem', fontSize: '13px', color: '#475569', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {candidate.extractedProfile.experiences[0].responsibilities?.slice(0, 3).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Application Track & Activity History */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Position Alignment Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ fontSize: '1rem' }}>Position Association</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Assigned Requisition</span>
                  <strong style={{ color: '#0f172a' }}>{candidate.positionTitle}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Department</span>
                  <strong style={{ color: '#0f172a' }}>{candidate.positionDepartment}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Application Status</span>
                  <strong style={{ color: '#6366f1' }}>{candidate.applicationStatus}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#64748b' }}>Dossier Integrity</span>
                  <span className="badge badge-success">{candidate.verificationStatus}</span>
                </div>
              </div>
            </div>

            {/* Candidate Activity History Stream */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <History size={16} color="#6366f1" />
                  <span>Activity History</span>
                </h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1rem 1.25rem' }}>
                {activities.map((act) => (
                  <div key={act.id} style={{ display: 'flex', flexDirection: 'column', gap: '2px', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9', fontSize: '12.5px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 600 }}>
                      <span>{act.action}</span>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                        {new Date(act.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p style={{ color: '#64748b', fontSize: '11.5px', margin: 0 }}>
                      {act.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: EXPERIENCE
          ========================================================================= */}
      {activeTab === 'experience' && (
        <CandidateExperienceView
          experiences={candidate.extractedProfile?.experiences || []}
          onUpdateExperiences={handleUpdateExperiences}
        />
      )}

      {/* =========================================================================
          TAB 3: SKILLS & QUALIFICATIONS
          ========================================================================= */}
      {activeTab === 'skills' && (
        <CandidateSkillsView
          skills={candidate.extractedProfile?.skills || []}
          education={candidate.extractedProfile?.education || []}
          certifications={candidate.extractedProfile?.certifications || []}
          onUpdateSkills={handleUpdateSkills}
          onUpdateEducation={handleUpdateEducation}
          onUpdateCertifications={handleUpdateCertifications}
        />
      )}

      {/* =========================================================================
          TAB 4: POSITION REQUIREMENT MAPPING (EVALUATION)
          ========================================================================= */}
      {activeTab === 'evaluation' && (
        <CandidateEvidenceView
          evidences={evidences}
          position={position || undefined}
          onUpdateEvidence={handleUpdateEvidence}
        />
      )}

      {/* =========================================================================
          TAB 5: DOCUMENTS & RAW EXTRACT
          ========================================================================= */}
      {activeTab === 'documents' && (
        <CVDocumentViewer
          candidate={candidate}
          onReplaceDocument={handleReplaceDocument}
        />
      )}

      {/* =========================================================================
          TAB 6: EXTRACTION VERIFICATION REVIEW
          ========================================================================= */}
      {activeTab === 'review' && (
        <ExtractionReview
          candidate={candidate}
          onConfirmVerification={handleConfirmVerification}
        />
      )}
    </div>
  );
};

export default CandidateDetailPage;
