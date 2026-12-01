import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  RefreshCw,
  History,
  FileDown,
  Users,
  AlertTriangle,
  CheckCircle2,
  Layers,
  BarChart2,
  Compass
} from 'lucide-react';
import { Candidate, Position } from '../../types';
import {
  CandidateEvaluation,
  EvaluationRating,
  InterviewQuestion,
  EvaluationVersionHistory
} from '../../services/ai/aiTypes';
import { aiEvaluationService } from '../../services/ai/aiEvaluationService';
import { Button } from '../common/Button';
import { WeightedScoreSummaryCard } from './WeightedScoreSummaryCard';
import { CompetencyRadarChart } from './CompetencyRadarChart';
import { CompetencyBarChart } from './CompetencyBarChart';
import { ExecutiveSummaryCard } from './ExecutiveSummaryCard';
import { CompetencyAssessmentList } from './CompetencyAssessmentList';
import { StrengthsAndGapsView } from './StrengthsAndGapsView';
import { InterviewIntelligenceView } from './InterviewIntelligenceView';
import { EvaluationHistoryModal } from './EvaluationHistoryModal';

interface CandidateEvaluationWorkspaceProps {
  candidate: Candidate;
  position: Position | null;
  onCandidateUpdated?: () => void;
  onOpenCompare?: () => void;
}

export const CandidateEvaluationWorkspace: React.FC<CandidateEvaluationWorkspaceProps> = ({
  candidate,
  position,
  onCandidateUpdated,
  onOpenCompare
}) => {
  const navigate = useNavigate();
  const [evaluation, setEvaluation] = useState<CandidateEvaluation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [chartView, setChartView] = useState<'radar' | 'bars'>('bars');
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyList, setHistoryList] = useState<EvaluationVersionHistory[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const loadEvaluation = async () => {
    if (!candidate || !position) return;

    let currentEval = aiEvaluationService.getEvaluationForCandidate(candidate.id);

    // If no evaluation exists yet, generate initial grounded evaluation
    if (!currentEval) {
      setIsLoading(true);
      try {
        currentEval = await aiEvaluationService.generateEvaluation(candidate, position);
      } catch (err) {
        console.error('Failed to generate initial evaluation:', err);
      } finally {
        setIsLoading(false);
      }
    }

    if (currentEval) {
      // Check if outdated
      const outdatedCheck = aiEvaluationService.checkIsOutdated(currentEval, position, candidate);
      if (outdatedCheck.isOutdated) {
        currentEval = {
          ...currentEval,
          isOutdated: true,
          outdatedReason: outdatedCheck.reason
        };
      }
      setEvaluation(currentEval);
      setHistoryList(aiEvaluationService.getEvaluationHistory(candidate.id));
    }
  };

  useEffect(() => {
    loadEvaluation();
  }, [candidate.id, position?.id]);

  const handleGenerateOrRegenerate = async () => {
    if (!candidate || !position) return;
    setIsLoading(true);
    try {
      const freshEval = await aiEvaluationService.generateEvaluation(candidate, position);
      setEvaluation(freshEval);
      setHistoryList(aiEvaluationService.getEvaluationHistory(candidate.id));
      showToast('Candidate evaluation re-calibrated successfully.');
      if (onCandidateUpdated) onCandidateUpdated();
    } catch (err) {
      console.error('Generation error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateRating = (
    criterionId: string,
    newRating: EvaluationRating,
    notes?: string
  ) => {
    const updated = aiEvaluationService.updateCriterionRating(
      candidate.id,
      criterionId,
      newRating,
      notes
    );
    if (updated) {
      setEvaluation(updated);
      showToast('Rating adjustment saved.');
    }
  };

  const handleVerifyCriterion = (criterionId: string, verified: boolean) => {
    const updated = aiEvaluationService.verifyCriterion(candidate.id, criterionId, verified);
    if (updated) {
      setEvaluation(updated);
      showToast(verified ? 'Criterion marked as Verified.' : 'Verification removed.');
    }
  };

  const handleFlagEvidence = (criterionId: string, isFlagged: boolean, notes?: string) => {
    const updated = aiEvaluationService.flagIncorrectEvidence(
      candidate.id,
      criterionId,
      isFlagged,
      notes
    );
    if (updated) {
      setEvaluation(updated);
      showToast(isFlagged ? 'Evidence flagged for review.' : 'Flag cleared.');
    }
  };

  const handleToggleSaveQuestion = (questionId: string) => {
    const updated = aiEvaluationService.toggleSaveQuestion(candidate.id, questionId);
    if (updated) {
      setEvaluation(updated);
    }
  };

  const handleAddCustomQuestion = (q: Omit<InterviewQuestion, 'id'>) => {
    const updated = aiEvaluationService.addCustomQuestion(candidate.id, q);
    if (updated) {
      setEvaluation(updated);
      showToast('Custom interview question added.');
    }
  };

  const handleRemoveQuestion = (questionId: string) => {
    const updated = aiEvaluationService.removeQuestion(candidate.id, questionId);
    if (updated) {
      setEvaluation(updated);
      showToast('Question removed.');
    }
  };

  const handleExportReport = () => {
    window.print();
  };

  if (!position) {
    return (
      <div className="eval-workspace-container">
        <div className="placeholder-card" style={{ padding: '2.5rem', textAlign: 'center' }}>
          <AlertTriangle size={28} color="#f59e0b" style={{ margin: '0 auto 12px' }} />
          <h3>No Position Associated</h3>
          <p style={{ color: '#64748b', fontSize: '13px', maxWidth: '400px', margin: '0 auto' }}>
            To generate an objective evaluation, this candidate must be linked to an open position with configured evaluation criteria.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="eval-workspace-container">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="eval-floating-toast">
          <CheckCircle2 size={16} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Outdated Warning Banner */}
      {evaluation?.isOutdated && (
        <div className="eval-outdated-banner">
          <div className="outdated-banner-left">
            <AlertTriangle size={18} color="#b45309" />
            <div>
              <strong>Evaluation Outdated:</strong> {evaluation.outdatedReason || 'Position criteria or candidate profile changed.'}
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleGenerateOrRegenerate}
            disabled={isLoading}
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            <span>Regenerate Evaluation</span>
          </Button>
        </div>
      )}

      {/* Workspace Header / Actions */}
      <div className="eval-workspace-toolbar">
        <div className="workspace-toolbar-left">
          <div className="eval-live-indicator">
            <span className="live-dot" />
            <span className="live-text">Demo AI Evaluation Engine</span>
          </div>
          <div className="eval-version-tag">Version {evaluation?.evaluationVersion || 1}</div>
          <div className="eval-position-pill">
            Role: <strong>{position.title}</strong>
          </div>
        </div>

        <div className="workspace-toolbar-actions">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleGenerateOrRegenerate}
            disabled={isLoading}
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            <span>{isLoading ? 'Calibrating...' : 'Regenerate Evaluation'}</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsHistoryModalOpen(true)}
          >
            <History size={14} />
            <span>History ({historyList.length})</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenCompare || (() => navigate(`/candidates/compare?positionId=${position.id}&selected=${candidate.id}`))}
          >
            <Users size={14} />
            <span>Compare Candidates</span>
          </Button>

          <Button variant="secondary" size="sm" onClick={handleExportReport}>
            <FileDown size={14} />
            <span>Export Report</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="eval-loading-state">
          <RefreshCw size={32} className="animate-spin" color="#6366f1" />
          <h4>Calibrating Candidate Evidence...</h4>
          <p>Mapping extracted CV details against "{position.title}" criteria rubric.</p>
        </div>
      ) : evaluation ? (
        <>
          {/* Top Analytics Row: Score Hero + Visual Analytics */}
          <div className="eval-top-analytics-grid">
            {/* Score & Coverage Hero Card */}
            <WeightedScoreSummaryCard metrics={evaluation.metrics} isDemo={true} />

            {/* Visual Analytics Card */}
            <div className="eval-section-card visual-analytics-card">
              <div className="eval-section-header">
                <div className="eval-section-title-wrap">
                  <BarChart2 size={18} className="eval-section-icon" />
                  <h3 className="eval-section-title">Competency Distribution</h3>
                </div>
                <div className="chart-view-toggle-pills">
                  <button
                    type="button"
                    className={`chart-view-btn ${chartView === 'bars' ? 'is-active' : ''}`}
                    onClick={() => setChartView('bars')}
                  >
                    Bars
                  </button>
                  <button
                    type="button"
                    className={`chart-view-btn ${chartView === 'radar' ? 'is-active' : ''}`}
                    onClick={() => setChartView('radar')}
                  >
                    Radar
                  </button>
                </div>
              </div>

              <div className="chart-render-body">
                {chartView === 'bars' ? (
                  <CompetencyBarChart assessments={evaluation.criterionAssessments} />
                ) : (
                  <CompetencyRadarChart assessments={evaluation.criterionAssessments} />
                )}
              </div>
            </div>
          </div>

          {/* Executive Summary */}
          <ExecutiveSummaryCard
            summary={evaluation.executiveSummary}
            candidateName={candidate.fullName}
          />

          {/* Position Criteria Assessment */}
          <CompetencyAssessmentList
            assessments={evaluation.criterionAssessments}
            onUpdateRating={handleUpdateRating}
            onVerifyCriterion={handleVerifyCriterion}
            onFlagEvidence={handleFlagEvidence}
          />

          {/* Strengths & Development Areas */}
          <StrengthsAndGapsView
            strengths={evaluation.strengths}
            developmentAreas={evaluation.developmentAreas}
          />

          {/* Interview Intelligence & Questions */}
          <InterviewIntelligenceView
            questions={evaluation.interviewQuestions}
            onToggleSave={handleToggleSaveQuestion}
            onAddCustomQuestion={handleAddCustomQuestion}
            onRemoveQuestion={handleRemoveQuestion}
          />
        </>
      ) : null}

      {/* History Modal */}
      <EvaluationHistoryModal
        isOpen={isHistoryModalOpen}
        history={historyList}
        currentVersion={evaluation?.evaluationVersion || 1}
        onClose={() => setIsHistoryModalOpen(false)}
        onSelectVersion={(item) => {
          setEvaluation(item.evaluationSnapshot);
          setIsHistoryModalOpen(false);
          showToast(`Viewing evaluation version ${item.version}`);
        }}
      />
    </div>
  );
};
