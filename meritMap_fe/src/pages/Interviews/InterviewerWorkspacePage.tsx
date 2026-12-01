import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Video,
  User,
  Sliders,
  AlertCircle,
  Sparkles,
  HelpCircle,
  FileCheck2,
  CheckCircle2
} from 'lucide-react';
import { Interview, Position, Candidate, AssignedInterviewer, DEMO_INTERVIEWERS } from '../../types';
import { interviewService } from '../../services/interviews/interviewService';
import { positionsService } from '../../services/positionsService';
import { candidatesService } from '../../services/candidatesService';
import { InterviewerSelector } from '../../components/interviews/InterviewerSelector';
import { InterviewScorecard } from '../../components/interviews/InterviewScorecard';
import { InterviewStatusBadge, InterviewRoundBadge } from '../../components/interviews/InterviewStatusBadge';
import { Button } from '../../components/common/Button';

export const InterviewerWorkspacePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [interview, setInterview] = useState<Interview | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [candidate, setCandidate] = useState<Candidate | null>(null);

  // Active simulated interviewer
  const [currentInterviewer, setCurrentInterviewer] = useState<AssignedInterviewer>(DEMO_INTERVIEWERS[0]);

  const loadData = () => {
    if (!id) return;
    const inv = interviewService.getInterviewById(id);
    if (inv) {
      setInterview(inv);
      const pos = positionsService.getPositionById(inv.positionId);
      setPosition(pos || null);
      const cand = candidatesService.getCandidateById(inv.candidateId);
      setCandidate(cand || null);

      // Default active interviewer to first assigned interviewer
      if (inv.assignedInterviewers.length > 0) {
        setCurrentInterviewer(inv.assignedInterviewers[0]);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  if (!interview) {
    return (
      <div className="page-container" style={{ textAlign: 'center', padding: '4rem 1.5rem' }}>
        <AlertCircle size={36} color="#ef4444" style={{ margin: '0 auto 12px' }} />
        <h2>Interview Not Found</h2>
        <Button variant="secondary" onClick={() => navigate('/interviews')}>
          Back to Interviews Directory
        </Button>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Back button */}
      <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button
          variant="secondary"
          size="sm"
          icon={<ArrowLeft size={14} />}
          onClick={() => navigate(`/interviews/${interview.id}`)}
        >
          Back to Interview Details
        </Button>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button
            variant="secondary"
            size="sm"
            icon={<Sliders size={13} />}
            onClick={() => navigate(`/interviews/${interview.id}?tab=calibration`)}
          >
            <span>Calibration Workspace</span>
          </Button>
        </div>
      </div>

      {/* Header Banner */}
      <div className="card" style={{ padding: '1.25rem 1.5rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                {interview.title}
              </h2>
              <InterviewRoundBadge round={interview.round} customName={interview.customRoundName} />
              <InterviewStatusBadge status={interview.status} />
            </div>

            <div style={{ fontSize: '13px', color: '#64748b' }}>
              Candidate: <strong>{interview.candidateName}</strong> • Position: <strong>{interview.positionTitle}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '12px', color: '#475569' }}>
            <span>
              <Calendar size={12} style={{ display: 'inline', marginRight: '4px' }} />
              {new Date(interview.date).toLocaleDateString()} at {interview.startTime}
            </span>
            <span>
              <Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />
              {interview.durationMinutes} mins
            </span>
          </div>
        </div>
      </div>

      {/* Simulated Evaluator Persona Selector */}
      <InterviewerSelector
        currentInterviewer={currentInterviewer}
        availableInterviewers={
          interview.assignedInterviewers.length > 0
            ? interview.assignedInterviewers
            : DEMO_INTERVIEWERS
        }
        onSelectInterviewer={(inv) => setCurrentInterviewer(inv)}
      />

      {/* Independent Evaluator Scorecard */}
      <InterviewScorecard
        key={`${interview.id}_${currentInterviewer.id}`}
        interview={interview}
        interviewer={currentInterviewer}
        position={position}
        onScorecardSubmitted={() => {
          loadData();
        }}
      />
    </div>
  );
};

export default InterviewerWorkspacePage;
