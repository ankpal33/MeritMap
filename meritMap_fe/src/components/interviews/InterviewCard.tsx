import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Video,
  MapPin,
  Users,
  FileText,
  Sliders,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  MoreVertical
} from 'lucide-react';
import { Interview } from '../../types';
import { InterviewStatusBadge, InterviewRoundBadge } from './InterviewStatusBadge';
import { Button } from '../common/Button';

interface InterviewCardProps {
  interview: Interview;
  onRefresh?: () => void;
  onCancel?: (interview: Interview) => void;
  onComplete?: (interview: Interview) => void;
}

export const InterviewCard: React.FC<InterviewCardProps> = ({
  interview,
  onRefresh,
  onCancel,
  onComplete
}) => {
  const navigate = useNavigate();

  const isCompleted = interview.status === 'Completed';
  const hasCalibration = interview.calibrationDecision !== undefined;
  const isOnline = interview.mode === 'Online';
  const allScorecardsSubmitted =
    interview.scorecardsCount > 0 &&
    interview.scorecardsCompletedCount === interview.scorecardsCount;

  return (
    <div className={`interview-list-card status-card-${interview.status.toLowerCase()}`}>
      <div className="interview-card-top-row">
        {/* Left: Candidate Info */}
        <div className="candidate-interview-info">
          <div className="candidate-avatar-wrap">
            <img
              src={
                interview.candidateAvatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'
              }
              alt={interview.candidateName}
              className="candidate-avatar-img"
            />
          </div>
          <div>
            <div className="candidate-name-badge-row">
              <h3
                className="candidate-name-link"
                onClick={() => navigate(`/candidates/${interview.candidateId}`)}
              >
                {interview.candidateName}
              </h3>
              <InterviewRoundBadge round={interview.round} customName={interview.customRoundName} />
              <InterviewStatusBadge status={interview.status} />
            </div>
            <div className="interview-position-subtitle">
              {interview.positionTitle} • <span className="dept-tag">{interview.positionDepartment || 'Engineering'}</span>
            </div>
            <div className="interview-title-label">{interview.title}</div>
          </div>
        </div>

        {/* Right: Scorecard Progress Pill */}
        <div className="scorecard-completion-indicator">
          <div className="completion-count-label">
            Scorecards: <strong>{interview.scorecardsCompletedCount}/{interview.scorecardsCount}</strong>
          </div>
          <div className="scorecard-progress-bar-bg">
            <div
              className={`scorecard-progress-fill ${
                allScorecardsSubmitted ? 'progress-all-done' : ''
              }`}
              style={{
                width: `${
                  interview.scorecardsCount > 0
                    ? (interview.scorecardsCompletedCount / interview.scorecardsCount) * 100
                    : 0
                }%`
              }}
            />
          </div>
          {hasCalibration && (
            <span className="calibrated-tag">
              <CheckCircle2 size={11} color="#047857" />
              <span>Calibrated ({interview.calibrationDecision?.finalAssessment})</span>
            </span>
          )}
        </div>
      </div>

      {/* Middle Row: Meta Information (Date, Mode, Interviewers) */}
      <div className="interview-card-meta-row">
        <div className="meta-item">
          <Calendar size={14} color="#6366f1" />
          <span>{new Date(interview.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>

        <div className="meta-item">
          <Clock size={14} color="#64748b" />
          <span>
            {interview.startTime} ({interview.durationMinutes} mins, {interview.timeZone})
          </span>
        </div>

        <div className="meta-item">
          {isOnline ? <Video size={14} color="#0284c7" /> : <MapPin size={14} color="#059669" />}
          <span>{interview.mode}: {interview.meetingLocationOrUrl}</span>
        </div>

        <div className="meta-item interviewers-meta">
          <Users size={14} color="#6366f1" />
          <span className="interviewers-list-text">
            {interview.assignedInterviewers.map((inv) => inv.name).join(', ')}
          </span>
        </div>
      </div>

      {/* Bottom Actions Bar */}
      <div className="interview-card-actions-bar">
        <div className="actions-left">
          {interview.notes && (
            <span className="interview-notes-preview">
              <em>Note:</em> {interview.notes}
            </span>
          )}
        </div>

        <div className="actions-right">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/interviews/${interview.id}`)}
          >
            <span>View Interview Kit</span>
            <ChevronRight size={13} />
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={<FileText size={13} />}
            onClick={() => navigate(`/interviews/${interview.id}/scorecard`)}
          >
            <span>Scorecard Evaluator</span>
          </Button>

          {(allScorecardsSubmitted || isCompleted || hasCalibration) && (
            <Button
              variant="primary"
              size="sm"
              icon={<Sliders size={13} />}
              onClick={() => navigate(`/interviews/${interview.id}?tab=calibration`)}
            >
              <span>Recruiter Calibration</span>
            </Button>
          )}

          {interview.status === 'Scheduled' && onComplete && (
            <button
              type="button"
              className="btn-link-action"
              onClick={() => onComplete(interview)}
              title="Mark interview completed"
            >
              Mark Complete
            </button>
          )}

          {interview.status === 'Scheduled' && onCancel && (
            <button
              type="button"
              className="btn-link-danger"
              onClick={() => onCancel(interview)}
              title="Cancel scheduled interview"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
