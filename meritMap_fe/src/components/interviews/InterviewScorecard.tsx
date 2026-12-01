import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  CheckCircle2,
  Save,
  Lock,
  AlertCircle,
  HelpCircle,
  Sparkles,
  User,
  Clock,
  ShieldCheck,
  Check,
  ArrowRight,
  Info
} from 'lucide-react';
import {
  Interview,
  InterviewerScorecard,
  AssignedInterviewer,
  Position,
  ScorecardRating,
  OverallRecommendation,
  SCORECARD_RATING_SCALE
} from '../../types';
import { interviewScorecardService } from '../../services/interviews/interviewScorecardService';
import { Button } from '../common/Button';
import { ScoreRatingPill, RecommendationBadge } from './InterviewStatusBadge';

interface InterviewScorecardProps {
  interview: Interview;
  interviewer: AssignedInterviewer;
  position?: Position | null;
  onScorecardSubmitted?: (scorecard: InterviewerScorecard) => void;
}

export const InterviewScorecard: React.FC<InterviewScorecardProps> = ({
  interview,
  interviewer,
  position,
  onScorecardSubmitted
}) => {
  const [scorecard, setScorecard] = useState<InterviewerScorecard | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRevisions, setShowRevisions] = useState(false);

  useEffect(() => {
    const sc = interviewScorecardService.getOrCreateScorecard(interview, interviewer, position);
    setScorecard(sc);
    setValidationError(null);
  }, [interview.id, interviewer.id]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  if (!scorecard) return null;

  const isLocked = scorecard.status === 'Submitted';

  const handleRatingChange = (criterionId: string, rating: ScorecardRating) => {
    if (isLocked) return;
    setScorecard((prev) => {
      if (!prev) return null;
      const currentScores = { ...prev.criterionScores };
      currentScores[criterionId] = {
        ...currentScores[criterionId],
        rating
      };
      return { ...prev, criterionScores: currentScores };
    });
  };

  const handleEvidenceChange = (criterionId: string, notes: string) => {
    if (isLocked) return;
    setScorecard((prev) => {
      if (!prev) return null;
      const currentScores = { ...prev.criterionScores };
      currentScores[criterionId] = {
        ...currentScores[criterionId],
        evidenceNotes: notes
      };
      return { ...prev, criterionScores: currentScores };
    });
  };

  const handleQuestionFeedbackChange = (questionId: string, notes: string) => {
    if (isLocked) return;
    setScorecard((prev) => {
      if (!prev) return null;
      const currentFeedback = { ...prev.questionFeedback };
      currentFeedback[questionId] = {
        ...currentFeedback[questionId],
        notes
      };
      return { ...prev, questionFeedback: currentFeedback };
    });
  };

  const handleOverallRecommendationChange = (rec: OverallRecommendation) => {
    if (isLocked) return;
    setScorecard((prev) => (prev ? { ...prev, overallRecommendation: rec } : null));
  };

  const handleObservationsChange = (obs: string) => {
    if (isLocked) return;
    setScorecard((prev) => (prev ? { ...prev, overallObservations: obs } : null));
  };

  const handleSaveDraft = () => {
    if (!scorecard) return;
    interviewScorecardService.saveDraft(scorecard);
    showToast('Scorecard draft saved.');
  };

  const handleSubmitScorecard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scorecard) return;

    // Validate recommendation
    if (!scorecard.overallRecommendation) {
      setValidationError('Please select an overall hiring recommendation before submitting.');
      return;
    }

    // Validate evidence notes for assessed criteria
    const assessedCriteria = Object.values(scorecard.criterionScores).filter(
      (cs) => cs.rating !== 'Not Assessed'
    );

    if (assessedCriteria.length === 0) {
      setValidationError('Please assess at least one criterion before submitting your scorecard.');
      return;
    }

    for (const cs of assessedCriteria) {
      if (!cs.evidenceNotes || cs.evidenceNotes.trim().length < 15) {
        setValidationError(
          `Please provide supporting evidence / observations for "${cs.criterionName}" (minimum 15 characters).`
        );
        return;
      }
    }

    setIsSubmitting(true);
    setValidationError(null);

    try {
      const submitted = interviewScorecardService.submitScorecard(scorecard);
      setScorecard(submitted);
      showToast('Scorecard submitted successfully! Locked for calibration.');
      if (onScorecardSubmitted) onScorecardSubmitted(submitted);
    } catch (err: any) {
      setValidationError(err.message || 'Failed to submit scorecard.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="interview-scorecard-container">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="scorecard-toast">
          <CheckCircle2 size={16} color="#10b981" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Lock Banner if Submitted */}
      {isLocked && (
        <div className="scorecard-locked-banner">
          <Lock size={16} color="#047857" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <strong>
                Scorecard Submitted & Locked{' '}
                {scorecard.revisionNumber && scorecard.revisionNumber > 1 && (
                  <span style={{ fontSize: '11px', background: '#d1fae5', padding: '1px 6px', borderRadius: '4px', marginLeft: '6px' }}>
                    Revision {scorecard.revisionNumber}
                  </span>
                )}
              </strong>

              {scorecard.revisions && scorecard.revisions.length > 0 && (
                <button
                  type="button"
                  className="btn-link-action"
                  onClick={() => setShowRevisions(!showRevisions)}
                  style={{ color: '#047857', fontSize: '11.5px', padding: 0 }}
                >
                  {showRevisions ? 'Hide Revision History' : `View Prior Revisions (${scorecard.revisions.length})`}
                </button>
              )}
            </div>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#065f46' }}>
              Submitted by {scorecard.interviewerName} on{' '}
              {scorecard.submittedAt ? new Date(scorecard.submittedAt).toLocaleString() : 'recently'}.
              Independent feedback is locked for recruiter calibration. If corrections are needed, a lead recruiter can reopen this scorecard.
            </p>
          </div>
        </div>
      )}

      {/* Historical Revisions Drawer / Drawer Card */}
      {showRevisions && scorecard.revisions && scorecard.revisions.length > 0 && (
        <div className="card" style={{ background: '#f8fafc', border: '1px solid #cbd5e1', padding: '1rem 1.25rem' }}>
          <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', margin: '0 0 8px' }}>
            Historical Revision Snapshots
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {scorecard.revisions.map((rev) => (
              <div key={rev.revisionNumber} style={{ padding: '0.75rem', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#4338ca' }}>
                    Revision {rev.revisionNumber} Snapshot
                  </span>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>
                    Submitted: {new Date(rev.submittedAt).toLocaleString()}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#334155', margin: '4px 0' }}>
                  <strong>Recommendation:</strong> {rev.overallRecommendation || 'None'}
                </div>
                {rev.overallObservations && (
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontStyle: 'italic' }}>
                    "{rev.overallObservations}"
                  </div>
                )}
                {rev.reopenReason && (
                  <div style={{ fontSize: '11px', color: '#b45309', marginTop: '4px', background: '#fef3c7', padding: '4px 8px', borderRadius: '4px' }}>
                    <strong>Reopen reason:</strong> "{rev.reopenReason}" (by {rev.reopenedBy || 'Recruiter'})
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reopened Notification Banner if applies */}
      {!isLocked && scorecard.isReopened && (
        <div className="scorecard-reopened-banner">
          <AlertCircle size={16} color="#b45309" />
          <div>
            <strong>Scorecard Reopened by Recruiter</strong>
            <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#78350f' }}>
              Reason: "{scorecard.reopenReason || 'Clarification requested by recruiting lead'}" (Reopened by {scorecard.reopenedBy}).
            </p>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {validationError && (
        <div className="scorecard-error-banner">
          <AlertCircle size={16} />
          <span>{validationError}</span>
        </div>
      )}

      <form onSubmit={handleSubmitScorecard}>
        {/* SECTION 1: CRITERION-LEVEL EVALUATION */}
        <div className="scorecard-card">
          <div className="scorecard-card-header">
            <div>
              <h3 className="card-title">1. Criterion-Level Performance & Evidence</h3>
              <p className="card-subtitle">
                Rate candidate performance against the position's structured evaluation rubric. Supporting observations are required for all assessed criteria.
              </p>
            </div>
          </div>

          <div className="criteria-evaluation-list">
            {Object.values(scorecard.criterionScores).map((cs) => {
              return (
                <div key={cs.criterionId} className="criterion-eval-block">
                  <div className="criterion-eval-header">
                    <div>
                      <h4 className="criterion-name">{cs.criterionName}</h4>
                      <span className="criterion-sub">Evaluation Criterion</span>
                    </div>
                    <div>
                      <ScoreRatingPill rating={cs.rating} />
                    </div>
                  </div>

                  {/* 5-Level Rating Selector */}
                  <div className="rating-options-grid">
                    {SCORECARD_RATING_SCALE.map((opt) => {
                      const isSelected = cs.rating === opt.value;
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          disabled={isLocked}
                          className={`rating-option-btn ${isSelected ? 'is-selected' : ''}`}
                          style={{
                            borderColor: isSelected ? opt.color : undefined,
                            backgroundColor: isSelected ? `${opt.color}15` : undefined
                          }}
                          onClick={() => handleRatingChange(cs.criterionId, opt.value)}
                        >
                          <div className="rating-value-badge" style={{ color: opt.color }}>
                            {opt.value}
                          </div>
                          <div className="rating-label-text">{opt.label}</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Evidence Notes Input */}
                  <div className="evidence-input-group">
                    <label className="evidence-label">
                      <span>Supporting Observations & Evidence Notes *</span>
                      <span className="char-hint">
                        {cs.evidenceNotes?.length || 0} chars (min 15)
                      </span>
                    </label>
                    <textarea
                      className="form-textarea"
                      rows={3}
                      disabled={isLocked}
                      placeholder={`Record specific technical examples, trade-offs, and observations for ${cs.criterionName}...`}
                      value={cs.evidenceNotes}
                      onChange={(e) => handleEvidenceChange(cs.criterionId, e.target.value)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 2: INTERVIEW KIT QUESTION-SPECIFIC FEEDBACK */}
        {interview.questions && interview.questions.length > 0 && (
          <div className="scorecard-card" style={{ marginTop: '1.5rem' }}>
            <div className="scorecard-card-header">
              <div>
                <h3 className="card-title">2. Interview Kit Question Observations</h3>
                <p className="card-subtitle">
                  Capture responses and follow-up prompts from the assigned interview questions.
                </p>
              </div>
            </div>

            <div className="questions-feedback-list">
              {interview.questions.map((q, idx) => {
                const fb = scorecard.questionFeedback[q.id];
                return (
                  <div key={q.id} className="question-feedback-block">
                    <div className="question-text-title">
                      <span className="q-num">Q{idx + 1}.</span> {q.questionText}
                    </div>
                    {q.expectedEvidenceGuidance && (
                      <div className="guidance-hint-box">
                        <Info size={13} color="#6366f1" />
                        <span>Guidance: {q.expectedEvidenceGuidance}</span>
                      </div>
                    )}
                    <textarea
                      className="form-textarea"
                      rows={2}
                      disabled={isLocked}
                      placeholder="Candidate's approach, technical accuracy, and depth..."
                      value={fb?.notes || ''}
                      onChange={(e) => handleQuestionFeedbackChange(q.id, e.target.value)}
                      style={{ marginTop: '8px' }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SECTION 3: OVERALL RECOMMENDATION & DEBRIEF */}
        <div className="scorecard-card" style={{ marginTop: '1.5rem' }}>
          <div className="scorecard-card-header">
            <div>
              <h3 className="card-title">3. Overall Hiring Recommendation</h3>
              <p className="card-subtitle">
                Synthesize your independent assessment for this candidate interview round.
              </p>
            </div>
          </div>

          <div className="recommendations-selector-grid">
            {(
              [
                'Strong No Hire',
                'No Hire',
                'Neutral / Leaning',
                'Hire',
                'Strong Hire'
              ] as OverallRecommendation[]
            ).map((rec) => {
              const isSelected = scorecard.overallRecommendation === rec;
              return (
                <button
                  key={rec}
                  type="button"
                  disabled={isLocked}
                  className={`rec-btn ${isSelected ? 'rec-selected' : ''}`}
                  onClick={() => handleOverallRecommendationChange(rec)}
                >
                  <RecommendationBadge recommendation={rec} size="md" />
                </button>
              );
            })}
          </div>

          <div className="evidence-input-group" style={{ marginTop: '1.25rem' }}>
            <label className="evidence-label">
              <span>Overall Observations & Synthesis Notes</span>
            </label>
            <textarea
              className="form-textarea"
              rows={3}
              disabled={isLocked}
              placeholder="Highlight standout strengths, risks, level fit, or suggested follow-up areas for subsequent interviewers..."
              value={scorecard.overallObservations}
              onChange={(e) => handleObservationsChange(e.target.value)}
            />
          </div>
        </div>

        {/* ACTIONS FOOTER */}
        {!isLocked && (
          <div className="scorecard-actions-footer">
            <Button
              variant="secondary"
              size="md"
              type="button"
              icon={<Save size={14} />}
              onClick={handleSaveDraft}
            >
              Save Draft
            </Button>

            <Button
              variant="primary"
              size="lg"
              type="submit"
              disabled={isSubmitting}
            >
              <FileCheck2 size={16} />
              <span>{isSubmitting ? 'Submitting Scorecard...' : 'Submit Independent Scorecard'}</span>
            </Button>
          </div>
        )}
      </form>
    </div>
  );
};
