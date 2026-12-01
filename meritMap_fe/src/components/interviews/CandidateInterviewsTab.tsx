import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Plus,
  Clock,
  Video,
  FileText,
  Sliders,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Award,
  Users
} from 'lucide-react';
import { Candidate, Position, Interview } from '../../types';
import { interviewService } from '../../services/interviews/interviewService';
import { Button } from '../common/Button';
import { InterviewStatusBadge, InterviewRoundBadge, RecommendationBadge } from './InterviewStatusBadge';
import { InterviewCreationWizard } from './InterviewCreationWizard';

interface CandidateInterviewsTabProps {
  candidate: Candidate;
  position: Position | null;
  onRefreshCandidate?: () => void;
}

export const CandidateInterviewsTab: React.FC<CandidateInterviewsTabProps> = ({
  candidate,
  position,
  onRefreshCandidate
}) => {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const loadData = () => {
    setInterviews(interviewService.getInterviewsByCandidateId(candidate.id));
  };

  useEffect(() => {
    loadData();
  }, [candidate.id]);

  const handleInterviewCreated = () => {
    loadData();
    if (onRefreshCandidate) onRefreshCandidate();
  };

  return (
    <div className="candidate-interviews-tab-container">
      {/* Top Controls Header */}
      <div className="tab-actions-header">
        <div>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: '0 0 2px' }}>
            Structured Interview Rounds & Scorecards ({interviews.length})
          </h3>
          <p style={{ fontSize: '12.5px', color: '#64748b', margin: 0 }}>
            Track scheduled interview sessions, independent evaluator scorecards, and recruiter calibration debriefs.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={14} />}
          onClick={() => setIsWizardOpen(true)}
        >
          Schedule Interview Round
        </Button>
      </div>

      {/* List of Interviews */}
      {interviews.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
          {interviews.map((inv) => {
            const isCompleted = inv.status === 'Completed';
            const hasCalibration = inv.calibrationDecision !== undefined;

            return (
              <div key={inv.id} className="card" style={{ padding: '1.25rem 1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                        {inv.title}
                      </h4>
                      <InterviewRoundBadge round={inv.round} customName={inv.customRoundName} />
                      <InterviewStatusBadge status={inv.status} />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', fontSize: '12.5px', color: '#64748b', marginTop: '6px', flexWrap: 'wrap' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Calendar size={13} color="#6366f1" />
                        <strong>{new Date(inv.date).toLocaleDateString()}</strong> at {inv.startTime} ({inv.durationMinutes} mins)
                      </span>

                      <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Video size={13} color="#0284c7" />
                        {inv.mode}: {inv.meetingLocationOrUrl}
                      </span>

                      <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Users size={13} color="#6366f1" />
                        Evaluators: <strong>{inv.assignedInterviewers.map((i) => i.name).join(', ')}</strong>
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<FileText size={13} />}
                      onClick={() => navigate(`/interviews/${inv.id}/scorecard`)}
                    >
                      <span>Evaluator Scorecard</span>
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/interviews/${inv.id}`)}
                    >
                      <span>View Kit</span>
                      <ChevronRight size={13} />
                    </Button>

                    {(isCompleted || hasCalibration || inv.scorecardsCompletedCount > 0) && (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Sliders size={13} />}
                        onClick={() => navigate(`/interviews/${inv.id}?tab=calibration`)}
                      >
                        <span>Calibration</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* Scorecard Progress Strip */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    Scorecards: <strong>{inv.scorecardsCompletedCount} / {inv.scorecardsCount} submitted</strong>
                  </div>

                  {hasCalibration && inv.calibrationDecision && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '12px', color: '#047857', fontWeight: 600 }}>
                        Recruiter Assessment:
                      </span>
                      <RecommendationBadge recommendation={inv.calibrationDecision.finalAssessment} />
                    </div>
                  )}
                </div>

                {/* Calibration Notes snippet if calibrated */}
                {inv.calibrationDecision && (
                  <div style={{ marginTop: '0.75rem', padding: '0.75rem 1rem', background: '#ecfdf5', borderRadius: '6px', border: '1px solid #a7f3d0', fontSize: '12.5px', color: '#065f46' }}>
                    <strong>Calibration Synthesis:</strong> "{inv.calibrationDecision.calibrationNotes}"
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card" style={{ padding: '3rem 1.5rem', textAlign: 'center', marginTop: '1.25rem' }}>
          <Calendar size={36} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
          <h4 style={{ fontSize: '15px', color: '#0f172a', margin: '0 0 6px' }}>No Interview Rounds Scheduled</h4>
          <p style={{ color: '#64748b', fontSize: '13px', maxWidth: '420px', margin: '0 auto 1.25rem' }}>
            Plan structured interview kits, assign evaluators, and track rubric scorecards for {candidate.fullName}.
          </p>
          <Button
            variant="primary"
            size="md"
            icon={<Plus size={15} />}
            onClick={() => setIsWizardOpen(true)}
          >
            Schedule First Interview
          </Button>
        </div>
      )}

      {/* Creation Wizard Modal */}
      <InterviewCreationWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        preselectedCandidateId={candidate.id}
        onInterviewCreated={handleInterviewCreated}
      />
    </div>
  );
};
