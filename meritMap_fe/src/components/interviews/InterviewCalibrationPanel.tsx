import React, { useState } from 'react';
import {
  Sliders,
  CheckCircle2,
  AlertTriangle,
  FileText,
  UserCheck,
  RefreshCw,
  MessageSquare,
  Lock,
  Plus,
  Trash2,
  Check,
  Award,
  Sparkles
} from 'lucide-react';
import {
  Interview,
  Position,
  InterviewerScorecard,
  RecruiterCalibrationDecision
} from '../../types';
import {
  interviewCalibrationService,
  CalibrationSummary
} from '../../services/interviews/interviewCalibrationService';
import { interviewScorecardService } from '../../services/interviews/interviewScorecardService';
import { interviewService } from '../../services/interviews/interviewService';
import { Button } from '../common/Button';
import { ScoreRatingPill, RecommendationBadge } from './InterviewStatusBadge';

interface InterviewCalibrationPanelProps {
  interview: Interview;
  position?: Position | null;
  onCalibrationSaved?: (interview: Interview) => void;
}

export const InterviewCalibrationPanel: React.FC<InterviewCalibrationPanelProps> = ({
  interview,
  position,
  onCalibrationSaved
}) => {
  const [summary, setSummary] = useState<CalibrationSummary>(
    interviewCalibrationService.getCalibrationSummary(interview, position)
  );

  const [finalAssessment, setFinalAssessment] = useState<
    | 'Strong Hire'
    | 'Hire'
    | 'Neutral'
    | 'No Hire'
    | 'Strong No Hire'
    | 'Needs Follow-up Round'
  >(interview.calibrationDecision?.finalAssessment || 'Hire');

  const [calibrationNotes, setCalibrationNotes] = useState(
    interview.calibrationDecision?.calibrationNotes || ''
  );
  const [actionItems, setActionItems] = useState<string[]>(
    interview.calibrationDecision?.actionItems || ['']
  );

  const [reopenTargetId, setReopenTargetId] = useState<string | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const refreshSummary = () => {
    setSummary(interviewCalibrationService.getCalibrationSummary(interview, position));
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleReopenScorecard = (scorecardId: string) => {
    if (!reopenReason.trim()) return;
    interviewScorecardService.reopenScorecard(scorecardId, reopenReason.trim());
    setReopenTargetId(null);
    setReopenReason('');
    refreshSummary();
    showToast('Scorecard reopened. Interviewer can now edit and resubmit.');
  };

  const handleAddActionItem = () => {
    setActionItems((prev) => [...prev, '']);
  };

  const handleUpdateActionItem = (idx: number, val: string) => {
    setActionItems((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const handleRemoveActionItem = (idx: number) => {
    setActionItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveCalibration = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanActionItems = actionItems.filter((a) => a.trim().length > 0);
    const updated = interviewService.calibrateInterview(interview.id, {
      interviewId: interview.id,
      candidateId: interview.candidateId,
      recruiterName: 'Alex Rivera (Lead Technical Recruiter)',
      finalAssessment,
      calibrationNotes: calibrationNotes.trim() || 'Recruiter debrief completed and calibrated.',
      agreementsSummary: summary.agreements.join(' | ') || 'General alignment across core competencies.',
      disagreementsSummary: summary.divergences.join(' | ') || 'No significant rating divergence.',
      actionItems: cleanActionItems
    });

    if (updated) {
      showToast('Recruiter calibration decision saved successfully.');
      if (onCalibrationSaved) onCalibrationSaved(updated);
    }
  };

  const scorecards = interviewScorecardService.getScorecardsForInterview(interview.id);

  return (
    <div className="interview-calibration-panel">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="calibration-toast">
          <CheckCircle2 size={16} color="#10b981" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="calibration-header-card">
        <div className="calibration-header-left">
          <div className="calibration-icon-box">
            <Sliders size={20} color="#6366f1" />
          </div>
          <div>
            <h3 className="calibration-title">Recruiter Calibration Workspace</h3>
            <p className="calibration-subtitle">
              Compare independent interviewer scorecards, evaluate rating divergence, and finalize the human hiring decision.
            </p>
          </div>
        </div>

        <div className="calibration-stats-pill">
          <span>
            Scorecards Completed: <strong>{summary.submittedScorecards} / {summary.totalScorecards}</strong>
          </span>
        </div>
      </div>

      {/* Reopen Modal / Form if active */}
      {reopenTargetId && (
        <div className="reopen-modal-card">
          <div className="reopen-header">
            <AlertTriangle size={16} color="#b45309" />
            <strong>Request Clarification / Reopen Scorecard</strong>
          </div>
          <p className="reopen-desc">
            Provide a clear note explaining why this scorecard is being reopened for clarification. This will be recorded in candidate activity history.
          </p>
          <textarea
            className="form-textarea"
            rows={2}
            placeholder="e.g. Please clarify notes on System Design depth following candidate debrief discussion..."
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
          />
          <div className="reopen-actions">
            <Button variant="secondary" size="sm" onClick={() => setReopenTargetId(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!reopenReason.trim()}
              onClick={() => handleReopenScorecard(reopenTargetId)}
            >
              Confirm & Reopen Scorecard
            </Button>
          </div>
        </div>
      )}

      {/* Divergence & Agreement Highlights */}
      {(summary.divergences.length > 0 || summary.agreements.length > 0) && (
        <div className="calibration-insights-grid">
          {summary.divergences.length > 0 && (
            <div className="insight-card divergence-card">
              <div className="insight-header">
                <AlertTriangle size={16} color="#dc2626" />
                <h4 style={{ color: '#991b1b' }}>Rating Divergence Detected ({summary.divergences.length})</h4>
              </div>
              <ul className="insight-list">
                {summary.divergences.map((div, i) => (
                  <li key={i}>{div}</li>
                ))}
              </ul>
            </div>
          )}

          {summary.agreements.length > 0 && (
            <div className="insight-card agreement-card">
              <div className="insight-header">
                <CheckCircle2 size={16} color="#059669" />
                <h4 style={{ color: '#065f46' }}>Consensus Highlights ({summary.agreements.length})</h4>
              </div>
              <ul className="insight-list">
                {summary.agreements.map((agr, i) => (
                  <li key={i}>{agr}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* MATRIX TABLE: CRITERION-BY-CRITERION COMPARISON */}
      <div className="card" style={{ marginTop: '1.25rem' }}>
        <div className="card-header">
          <div className="card-title-group">
            <h3 className="card-title">Criterion-by-Criterion Evaluation Matrix</h3>
            <p className="card-subtitle">
              Side-by-side comparison of individual ratings and supporting evidence notes. Average ratings are descriptive statistics only.
            </p>
          </div>
        </div>

        <div className="table-container">
          <table className="table calibration-table">
            <thead>
              <tr>
                <th style={{ width: '22%' }}>Evaluation Criterion</th>
                {summary.recommendations.map((rec, i) => (
                  <th key={i} style={{ width: '32%' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 700, color: '#0f172a' }}>{rec.interviewerName}</span>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>{rec.interviewerRole}</span>
                    </div>
                  </th>
                ))}
                <th style={{ width: '14%', textAlign: 'center' }}>Descriptive Mean</th>
              </tr>
            </thead>
            <tbody>
              {summary.criteriaRows.map((row) => {
                return (
                  <tr key={row.criterionId} className={row.hasDivergence ? 'row-divergence' : ''}>
                    <td>
                      <strong style={{ fontSize: '13px', color: '#0f172a' }}>{row.criterionName}</strong>
                      {row.hasDivergence && (
                        <div className="divergence-tag-label">
                          <AlertTriangle size={11} />
                          <span>Divergence Notice</span>
                        </div>
                      )}
                    </td>

                    {row.interviewerRatings.map((rating, i) => (
                      <td key={i}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                          <ScoreRatingPill rating={rating.rating} />
                        </div>
                        <p className="interviewer-evidence-snippet">{rating.evidenceNotes}</p>
                      </td>
                    ))}

                    <td style={{ textAlign: 'center' }}>
                      {row.averageRating !== null ? (
                        <div>
                          <span style={{ fontSize: '14px', fontWeight: 700, color: '#4338ca' }}>
                            {row.averageRating}
                          </span>
                          <span style={{ fontSize: '10px', color: '#64748b' }}> / 5</span>
                          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>(Avg)</div>
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '12px' }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* OVERALL RECOMMENDATIONS COMPARISON & SCORECARD ACTIONS */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Interviewer Debrief Summaries & Scorecard Controls</h3>
        </div>

        <div className="card-body">
          <div className="interviewer-debrief-grid">
            {scorecards.map((sc) => (
              <div key={sc.id} className="debrief-box">
                <div className="debrief-header">
                  <div>
                    <strong style={{ fontSize: '13.5px', color: '#0f172a' }}>{sc.interviewerName}</strong>
                    <div style={{ fontSize: '11.5px', color: '#64748b' }}>{sc.interviewerRole}</div>
                  </div>
                  <RecommendationBadge recommendation={sc.overallRecommendation} />
                </div>

                <div className="debrief-body">
                  <p style={{ fontSize: '12.5px', color: '#334155', lineHeight: 1.5, margin: 0 }}>
                    {sc.overallObservations || <em>No general observations entered.</em>}
                  </p>
                </div>

                <div className="debrief-footer">
                  <span style={{ fontSize: '11px', color: '#64748b' }}>
                    Status: <strong>{sc.status}</strong>{' '}
                    {sc.revisionNumber && sc.revisionNumber > 1 && (
                      <span style={{ color: '#4f46e5', fontWeight: 600 }}>• Rev {sc.revisionNumber}</span>
                    )}{' '}
                    {sc.submittedAt && `(${new Date(sc.submittedAt).toLocaleDateString()})`}
                  </span>

                  {sc.status === 'Submitted' && (
                    <button
                      type="button"
                      className="btn-reopen-scorecard"
                      onClick={() => setReopenTargetId(sc.id)}
                    >
                      <RefreshCw size={12} />
                      <span>Request Clarification</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RECRUITER FINAL CALIBRATION FORM */}
      <form onSubmit={handleSaveCalibration} style={{ marginTop: '1.5rem' }}>
        <div className="scorecard-card" style={{ border: '2px solid #818cf8', background: '#fcfdff' }}>
          <div className="scorecard-card-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={18} color="#6366f1" />
                <h3 className="card-title">Final Human Recruiter Assessment & Decision</h3>
              </div>
              <p className="card-subtitle">
                The final assessment must be a human recruiter decision taking all evidence, consensus, and divergence into account.
              </p>
            </div>
          </div>

          <div style={{ padding: '0 1.5rem 1.5rem' }}>
            <div className="form-field-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-field-label">Final Hiring Round Assessment *</label>
              <select
                className="form-select"
                value={finalAssessment}
                onChange={(e) => setFinalAssessment(e.target.value as any)}
              >
                <option value="Strong Hire">Strong Hire — Immediate Next Stage / Offer</option>
                <option value="Hire">Hire — Met or Exceeded Core Competencies</option>
                <option value="Needs Follow-up Round">Needs Follow-up Round — Clarify Specific Gaps</option>
                <option value="Neutral">Neutral — Borderline</option>
                <option value="No Hire">No Hire — Below Level Expectations</option>
                <option value="Strong No Hire">Strong No Hire</option>
              </select>
            </div>

            <div className="form-field-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-field-label">Recruiter Calibration Notes & Synthesis *</label>
              <textarea
                className="form-textarea"
                rows={3}
                placeholder="Synthesize the discussion from the interviewer debrief, rationalizing why this final assessment was reached..."
                value={calibrationNotes}
                onChange={(e) => setCalibrationNotes(e.target.value)}
              />
            </div>

            {/* Action Items */}
            <div className="form-field-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label className="form-field-label" style={{ margin: 0 }}>Follow-Up Action Items</label>
                <button
                  type="button"
                  className="btn-link-action"
                  onClick={handleAddActionItem}
                >
                  <Plus size={12} />
                  <span>Add Action</span>
                </button>
              </div>

              {actionItems.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Schedule offer review with hiring manager, check references..."
                    value={item}
                    onChange={(e) => handleUpdateActionItem(idx, e.target.value)}
                  />
                  {actionItems.length > 1 && (
                    <button
                      type="button"
                      className="btn-icon-danger"
                      onClick={() => handleRemoveActionItem(idx)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
              <Button variant="primary" size="lg" type="submit">
                <CheckCircle2 size={16} />
                <span>Save Recruiter Calibration Decision</span>
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
