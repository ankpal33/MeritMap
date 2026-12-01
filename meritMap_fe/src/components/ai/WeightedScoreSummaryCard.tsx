import React from 'react';
import { ShieldCheck, Info, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { WeightedEvaluationMetrics } from '../../services/ai/aiTypes';

interface WeightedScoreSummaryCardProps {
  metrics: WeightedEvaluationMetrics;
  isDemo?: boolean;
}

export const WeightedScoreSummaryCard: React.FC<WeightedScoreSummaryCardProps> = ({
  metrics,
  isDemo = true
}) => {
  const {
    weightedScore,
    rawScore,
    isScoreAvailable,
    totalCriteriaCount,
    evaluatedCriteriaCount,
    notEvaluatedCriteriaCount,
    totalRubricWeight,
    evaluatedRubricWeight,
    evidenceCoveragePercentage,
    countCoveragePercentage,
    ratingDistribution
  } = metrics;

  return (
    <div className="eval-summary-card">
      <div className="eval-summary-header">
        <div className="eval-summary-title-group">
          <div className="eval-ai-badge">
            <Sparkles size={14} />
            <span>{isDemo ? 'Demo AI Evaluation' : 'Verified Evaluation'}</span>
          </div>
          <h3 className="eval-summary-title">Calibrated Evidence Score</h3>
        </div>
        <div className="eval-coverage-pill" title={`${evaluatedRubricWeight}% of ${totalRubricWeight}% total rubric weight supported by evidence`}>
          <span className="coverage-label">Weighted Coverage</span>
          <span className="coverage-value">{evidenceCoveragePercentage}%</span>
          <span style={{ fontSize: '10px', color: '#64748b' }}>({evaluatedCriteriaCount} of {totalCriteriaCount} criteria)</span>
        </div>
      </div>

      <div className="eval-metrics-grid">
        {/* Main Weighted Score */}
        <div className="eval-score-hero">
          {isScoreAvailable && weightedScore !== null ? (
            <>
              <div className="eval-score-number-row">
                <span className="eval-score-big">{weightedScore}</span>
                <span className="eval-score-max">/ 100</span>
              </div>
              <div className="eval-raw-score">
                <span>Calibrated: <strong>{rawScore}</strong> on 5.0 scale</span>
              </div>
              <div className="eval-score-desc">
                Normalized across {evaluatedCriteriaCount} of {totalCriteriaCount} position criteria ({evaluatedRubricWeight}% rubric weight)
              </div>
            </>
          ) : (
            <>
              <div className="eval-score-number-row">
                <span className="eval-score-big" style={{ fontSize: '24px', color: '#94a3b8' }}>N/A</span>
              </div>
              <div className="eval-raw-score">
                <span style={{ color: '#64748b' }}>Insufficient Evidence</span>
              </div>
              <div className="eval-score-desc">
                Zero criteria have sufficient verifiable evidence to calculate a calibrated score.
              </div>
            </>
          )}
        </div>

        {/* Coverage & Criteria Breakdown */}
        <div className="eval-breakdown-panel">
          <div className="eval-coverage-bar-group">
            <div className="eval-coverage-bar-label">
              <span>Rubric Weight Covered</span>
              <span className="coverage-fraction">{evaluatedRubricWeight}% / {totalRubricWeight}% ({evaluatedCriteriaCount} of {totalCriteriaCount} criteria)</span>
            </div>
            <div className="eval-coverage-progress-bg">
              <div
                className="eval-coverage-progress-fill"
                style={{ width: `${evidenceCoveragePercentage}%` }}
                title={`Weighted coverage: ${evidenceCoveragePercentage}%`}
              />
            </div>
          </div>

          {/* Rating Distribution Chips */}
          <div className="eval-distribution-chips">
            <div className="dist-chip dist-excellent">
              <span className="dist-chip-dot" />
              <span className="dist-chip-label">Excellent (5):</span>
              <span className="dist-chip-count">{ratingDistribution.excellent}</span>
            </div>
            <div className="dist-chip dist-good">
              <span className="dist-chip-dot" />
              <span className="dist-chip-label">Good (4):</span>
              <span className="dist-chip-count">{ratingDistribution.good}</span>
            </div>
            <div className="dist-chip dist-partial">
              <span className="dist-chip-dot" />
              <span className="dist-chip-label">Partial (3):</span>
              <span className="dist-chip-count">{ratingDistribution.partial}</span>
            </div>
            <div className="dist-chip dist-notev">
              <span className="dist-chip-dot" />
              <span className="dist-chip-label">Not Evidenced:</span>
              <span className="dist-chip-count">{ratingDistribution.notEvidenced}</span>
            </div>
            {ratingDistribution.insufficientInfo > 0 && (
              <div className="dist-chip dist-insufficient">
                <span className="dist-chip-dot" />
                <span className="dist-chip-label">Insufficient:</span>
                <span className="dist-chip-count">{ratingDistribution.insufficientInfo}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mandatory Transparency & Anti-Bias Disclaimer */}
      <div className="eval-transparency-disclaimer">
        <Info size={16} className="disclaimer-icon" />
        <div className="disclaimer-text">
          <strong>Mathematical Transparency & Bias Safeguard:</strong> This calibrated score reflects only criteria with verifiable evidence in the candidate's CV. Unevidenced criteria ({notEvaluatedCriteriaCount}) are <em>excluded from the denominator</em> rather than penalized as zeroes. MeritMap does not calculate automated rejection probabilities or replace human decision-making.
        </div>
      </div>
    </div>
  );
};
