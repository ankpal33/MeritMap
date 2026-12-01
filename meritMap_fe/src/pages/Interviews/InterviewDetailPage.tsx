import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Video,
  MapPin,
  ArrowLeft,
  Users,
  FileText,
  Sliders,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  ExternalLink,
  Edit,
  Lock,
  MessageSquare
} from 'lucide-react';
import { Interview, Position, AssignedInterviewer } from '../../types';
import { interviewService } from '../../services/interviews/interviewService';
import { positionsService } from '../../services/positionsService';
import { interviewScorecardService } from '../../services/interviews/interviewScorecardService';
import { Button } from '../../components/common/Button';
import { InterviewStatusBadge, InterviewRoundBadge, RecommendationBadge } from '../../components/interviews/InterviewStatusBadge';
import { InterviewCalibrationPanel } from '../../components/interviews/InterviewCalibrationPanel';

export const InterviewDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [interview, setInterview] = useState<Interview | null>(null);
  const [position, setPosition] = useState<Position | null>(null);

  const initialTab = (searchParams.get('tab') as 'kit' | 'scorecards' | 'calibration') || 'kit';
  const [activeTab, setActiveTab] = useState<'kit' | 'scorecards' | 'calibration'>(initialTab);

  const loadData = () => {
    if (!id) return;
    const inv = interviewService.getInterviewById(id);
    if (inv) {
      setInterview(inv);
      const pos = positionsService.getPositionById(inv.positionId);
      setPosition(pos || null);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'calibration' || tabParam === 'scorecards' || tabParam === 'kit') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  if (!interview) {
    return (
      <div className="page-container" style={{ textAlign: 'center', padding: '4rem 1.5rem' }}>
        <AlertCircle size={36} color="#ef4444" style={{ margin: '0 auto 12px' }} />
        <h2>Interview Record Not Found</h2>
        <p style={{ color: '#64748b', fontSize: '14px', margin: '0 0 1.5rem' }}>
          The requested interview ID does not exist or was removed.
        </p>
        <Button variant="secondary" onClick={() => navigate('/interviews')}>
          Back to Interviews Directory
        </Button>
      </div>
    );
  }

  const handleTabChange = (tab: 'kit' | 'scorecards' | 'calibration') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const isCompleted = interview.status === 'Completed';
  const hasCalibration = interview.calibrationDecision !== undefined;
  const scorecards = interviewScorecardService.getScorecardsForInterview(interview.id);

  return (
    <div className="page-container">
      {/* Back button */}
      <div style={{ marginBottom: '1rem' }}>
        <Button
          variant="secondary"
          size="sm"
          icon={<ArrowLeft size={14} />}
          onClick={() => navigate('/interviews')}
        >
          Back to Interview Directory
        </Button>
      </div>

      {/* Main Header Card */}
      <div className="card" style={{ padding: '1.5rem 1.75rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          {/* Left: Info */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem' }}>
            <img
              src={
                interview.candidateAvatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'
              }
              alt={interview.candidateName}
              style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e2e8f0' }}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                  {interview.title}
                </h1>
                <InterviewRoundBadge round={interview.round} customName={interview.customRoundName} />
                <InterviewStatusBadge status={interview.status} />
              </div>

              <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '4px' }}>
                Candidate: <strong className="candidate-name-link" onClick={() => navigate(`/candidates/${interview.candidateId}`)}>{interview.candidateName}</strong> • Target Role: <strong>{interview.positionTitle}</strong> ({interview.positionDepartment || 'Engineering'})
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginTop: '10px', fontSize: '12.5px', color: '#64748b', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Calendar size={13} color="#6366f1" />
                  <strong>{new Date(interview.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</strong>
                </span>

                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Clock size={13} color="#64748b" />
                  {interview.startTime} ({interview.durationMinutes} mins, {interview.timeZone})
                </span>

                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Video size={13} color="#0284c7" />
                  {interview.mode}: <a href={interview.meetingLocationOrUrl} target="_blank" rel="noreferrer" style={{ color: '#0284c7' }}>{interview.meetingLocationOrUrl}</a>
                </span>
              </div>
            </div>
          </div>

          {/* Right: Quick actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button
              variant="secondary"
              size="md"
              icon={<FileText size={14} />}
              onClick={() => navigate(`/interviews/${interview.id}/scorecard`)}
            >
              <span>Open Evaluator Scorecard</span>
            </Button>

            <Button
              variant="primary"
              size="md"
              icon={<Sliders size={14} />}
              onClick={() => handleTabChange('calibration')}
            >
              <span>Calibration Workspace</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="tab-navigation" style={{ marginBottom: '1.5rem' }}>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'kit' ? 'active' : ''}`}
          onClick={() => handleTabChange('kit')}
        >
          <HelpCircle size={15} />
          <span>Interview Kit & Questions ({interview.questions?.length || 0})</span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === 'scorecards' ? 'active' : ''}`}
          onClick={() => handleTabChange('scorecards')}
        >
          <Users size={15} />
          <span>Assigned Evaluators & Scorecards ({interview.assignedInterviewers.length})</span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === 'calibration' ? 'active' : ''}`}
          onClick={() => handleTabChange('calibration')}
        >
          <Sliders size={15} />
          <span>Recruiter Calibration & Debrief</span>
          {hasCalibration && <span className="tab-badge" style={{ background: '#ecfdf5', color: '#047857' }}>Calibrated</span>}
        </button>
      </div>

      {/* TAB 1: INTERVIEW KIT & QUESTIONS */}
      {activeTab === 'kit' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title-group">
                <h3 className="card-title">Structured Interview Rubric Questions</h3>
                <p className="card-subtitle">
                  Deterministic Demo AI suggested questions aligned with {position?.title || 'position'} evaluation criteria.
                </p>
              </div>
            </div>

            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {interview.questions && interview.questions.length > 0 ? (
                interview.questions.map((q, idx) => (
                  <div key={q.id} style={{ padding: '1.25rem', background: '#fafbfc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#4f46e5', background: '#e0e7ff', padding: '2px 8px', borderRadius: '4px' }}>
                        Q{idx + 1} • {q.category}
                      </span>
                      {q.criterionName && (
                        <span style={{ fontSize: '11.5px', color: '#475569' }}>
                          Rubric Dimension: <strong>{q.criterionName}</strong>
                        </span>
                      )}
                    </div>

                    <h4 style={{ fontSize: '14.5px', fontWeight: 600, color: '#0f172a', margin: '4px 0 8px' }}>
                      {q.questionText}
                    </h4>

                    {q.intendedCompetency && (
                      <div style={{ fontSize: '12.5px', color: '#4338ca', marginBottom: '6px' }}>
                        <strong>Intended Competency:</strong> {q.intendedCompetency}
                      </div>
                    )}

                    {q.expectedEvidenceGuidance && (
                      <div style={{ fontSize: '12px', color: '#475569', background: '#f1f5f9', padding: '8px 12px', borderRadius: '6px', borderLeft: '3px solid #6366f1', marginBottom: '8px' }}>
                        <strong>Expected Evidence Guidance:</strong> {q.expectedEvidenceGuidance}
                      </div>
                    )}

                    {q.followUpPrompts && q.followUpPrompts.length > 0 && (
                      <div style={{ marginTop: '8px' }}>
                        <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#64748b' }}>Suggested Follow-Up Probes:</span>
                        <ul style={{ margin: '4px 0 0', paddingLeft: '20px', fontSize: '12px', color: '#334155' }}>
                          {q.followUpPrompts.map((p, pIdx) => (
                            <li key={pIdx}>{p}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem 0', color: '#94a3b8' }}>
                  No structured kit questions assigned to this round.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SCORECARDS & EVALUATORS */}
      {activeTab === 'scorecards' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title-group">
                <h3 className="card-title">Assigned Evaluators & Scorecard Progress</h3>
                <p className="card-subtitle">
                  Independent scorecards are protected: evaluators cannot view peers' unsubmitted ratings.
                </p>
              </div>
            </div>

            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                {interview.assignedInterviewers.map((inv) => {
                  const sc = scorecards.find((s) => s.interviewerId === inv.id);
                  const isSubmitted = sc?.status === 'Submitted';

                  return (
                    <div
                      key={inv.id}
                      style={{
                        padding: '1.25rem',
                        background: '#fafbfc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                          <img
                            src={inv.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'}
                            alt={inv.name}
                            style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                          />
                          <div>
                            <strong style={{ fontSize: '14px', color: '#0f172a' }}>{inv.name}</strong>
                            <div style={{ fontSize: '12px', color: '#6366f1' }}>{inv.role}</div>
                          </div>
                        </div>

                        {inv.responsibility && (
                          <div style={{ fontSize: '11.5px', color: '#64748b', margin: '4px 0 10px' }}>
                            Focus: {inv.responsibility}
                          </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                          <span style={{ fontSize: '12px', color: '#475569' }}>Scorecard:</span>
                          {isSubmitted ? (
                            <span style={{ fontSize: '11px', fontWeight: 600, color: '#047857', background: '#ecfdf5', padding: '2px 8px', borderRadius: '4px', border: '1px solid #a7f3d0' }}>
                              Submitted ({new Date(sc!.submittedAt!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                            </span>
                          ) : (
                            <span style={{ fontSize: '11px', color: '#b45309', background: '#fef3c7', padding: '2px 8px', borderRadius: '4px', border: '1px solid #fde68a' }}>
                              Pending Draft
                            </span>
                          )}
                        </div>

                        {isSubmitted && sc?.overallRecommendation && (
                          <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '11.5px', color: '#64748b' }}>Recommendation:</span>
                            <RecommendationBadge recommendation={sc.overallRecommendation} />
                          </div>
                        )}
                      </div>

                      <div style={{ marginTop: '1.25rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<FileText size={13} />}
                          onClick={() => navigate(`/interviews/${interview.id}/scorecard`)}
                          style={{ width: '100%', justifyContent: 'center' }}
                        >
                          <span>Open Scorecard as {inv.name.split(' ')[0]}</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RECRUITER CALIBRATION WORKSPACE */}
      {activeTab === 'calibration' && (
        <InterviewCalibrationPanel
          interview={interview}
          position={position}
          onCalibrationSaved={loadData}
        />
      )}
    </div>
  );
};

export default InterviewDetailPage;
