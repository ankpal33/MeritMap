import React from 'react';
import { History, X, Calendar, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';
import { EvaluationVersionHistory } from '../../services/ai/aiTypes';
import { Button } from '../common/Button';

interface EvaluationHistoryModalProps {
  isOpen: boolean;
  history: EvaluationVersionHistory[];
  currentVersion: number;
  onClose: () => void;
  onSelectVersion: (historyItem: EvaluationVersionHistory) => void;
}

export const EvaluationHistoryModal: React.FC<EvaluationHistoryModalProps> = ({
  isOpen,
  history,
  currentVersion,
  onClose,
  onSelectVersion
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop-overlay" onClick={onClose}>
      <div
        className="modal-dialog-panel"
        style={{ maxWidth: '640px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-dialog-header">
          <div className="modal-icon-wrapper">
            <History size={20} color="#6366f1" />
          </div>
          <div className="modal-header-texts">
            <h3 className="modal-dialog-title">Evaluation Version History</h3>
            <p className="modal-dialog-desc">
              Audit trail of candidate evaluations, calibrations, and criteria snapshots.
            </p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-dialog-body" style={{ padding: '0 1.5rem 1.5rem' }}>
          {history.length > 0 ? (
            <div className="eval-history-timeline">
              {history.map((item) => {
                const isCurrent = item.version === currentVersion;
                return (
                  <div
                    key={item.id}
                    className={`eval-history-item ${isCurrent ? 'is-current-version' : ''}`}
                  >
                    <div className="eval-history-badge-col">
                      <span className="eval-version-chip">v{item.version}</span>
                      {isCurrent && <span className="current-badge">Active</span>}
                    </div>

                    <div className="eval-history-main">
                      <div className="eval-history-row-header">
                        <span className="eval-history-provider">{item.provider}</span>
                        <span className="eval-history-date">
                          {new Date(item.generatedAt).toLocaleString()}
                        </span>
                      </div>

                      <div className="eval-history-metrics-row">
                        <span className="history-metric-item">
                          Score: <strong>{item.weightedScore !== null ? `${item.weightedScore} / 100` : 'N/A'}</strong>
                        </span>
                        <span className="history-metric-item">
                          Weighted Coverage: <strong>{item.evidenceCoverage}%</strong>
                        </span>
                        <span className="history-metric-item">
                          Criteria: <strong>{item.evaluationSnapshot?.criterionAssessments?.length || 5}</strong>
                        </span>
                      </div>

                      <div className="eval-history-summary-text">{item.summary}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="placeholder-card" style={{ padding: '2rem', textAlign: 'center' }}>
              <p>No historical evaluation versions found for this candidate.</p>
            </div>
          )}
        </div>

        <div className="modal-dialog-footer">
          <Button variant="secondary" size="md" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
