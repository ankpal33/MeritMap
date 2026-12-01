import React from 'react';
import {
  Award,
  BarChart2,
  CheckCircle,
  HelpCircle,
  AlertTriangle,
  FileSearch,
  Info
} from 'lucide-react';
import { EvaluationCoverageDistribution, CriterionEvidenceAvailabilityMetric } from '../../types';

interface EvaluationAnalyticsViewProps {
  coverage: EvaluationCoverageDistribution;
  evidenceAvailability: CriterionEvidenceAvailabilityMetric[];
}

export const EvaluationAnalyticsView: React.FC<EvaluationAnalyticsViewProps> = ({
  coverage,
  evidenceAvailability
}) => {
  return (
    <div className="eval-distribution-grid">
      {/* Score Tier Distribution */}
      <div className="eval-card">
        <div className="eval-card-header">
          <h4>Candidate Evaluation Score Distribution</h4>
          <span className="text-xs text-slate-500 font-medium">
            Total Assessed: {coverage.totalAssessed}
          </span>
        </div>

        <div className="distribution-bars">
          <div className="dist-bar-item">
            <div className="dist-bar-label-row">
              <span className="dist-bar-name">Strong Fit (90 - 100%)</span>
              <span className="dist-bar-pct">
                {coverage.scoreTiers.strongFit} ({coverage.totalAssessed ? Math.round((coverage.scoreTiers.strongFit / coverage.totalAssessed) * 100) : 0}%)
              </span>
            </div>
            <div className="dist-bar-track">
              <div
                className="dist-bar-fill"
                style={{
                  width: `${coverage.totalAssessed ? (coverage.scoreTiers.strongFit / coverage.totalAssessed) * 100 : 0}%`,
                  backgroundColor: '#10b981'
                }}
              />
            </div>
          </div>

          <div className="dist-bar-item">
            <div className="dist-bar-label-row">
              <span className="dist-bar-name">Proficient (75 - 89%)</span>
              <span className="dist-bar-pct">
                {coverage.scoreTiers.proficient} ({coverage.totalAssessed ? Math.round((coverage.scoreTiers.proficient / coverage.totalAssessed) * 100) : 0}%)
              </span>
            </div>
            <div className="dist-bar-track">
              <div
                className="dist-bar-fill"
                style={{
                  width: `${coverage.totalAssessed ? (coverage.scoreTiers.proficient / coverage.totalAssessed) * 100 : 0}%`,
                  backgroundColor: '#6366f1'
                }}
              />
            </div>
          </div>

          <div className="dist-bar-item">
            <div className="dist-bar-label-row">
              <span className="dist-bar-name">Moderate Fit (60 - 74%)</span>
              <span className="dist-bar-pct">
                {coverage.scoreTiers.moderate} ({coverage.totalAssessed ? Math.round((coverage.scoreTiers.moderate / coverage.totalAssessed) * 100) : 0}%)
              </span>
            </div>
            <div className="dist-bar-track">
              <div
                className="dist-bar-fill"
                style={{
                  width: `${coverage.totalAssessed ? (coverage.scoreTiers.moderate / coverage.totalAssessed) * 100 : 0}%`,
                  backgroundColor: '#f59e0b'
                }}
              />
            </div>
          </div>

          <div className="dist-bar-item">
            <div className="dist-bar-label-row">
              <span className="dist-bar-name">Developing (&lt; 60%)</span>
              <span className="dist-bar-pct">
                {coverage.scoreTiers.developing} ({coverage.totalAssessed ? Math.round((coverage.scoreTiers.developing / coverage.totalAssessed) * 100) : 0}%)
              </span>
            </div>
            <div className="dist-bar-track">
              <div
                className="dist-bar-fill"
                style={{
                  width: `${coverage.totalAssessed ? (coverage.scoreTiers.developing / coverage.totalAssessed) * 100 : 0}%`,
                  backgroundColor: '#ef4444'
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--color-slate-100)' }}>
          <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-500)', fontWeight: 600 }}>AVERAGE FIT SCORE</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-slate-900)' }}>{coverage.avgScore}%</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)', marginTop: '2px' }}>Excludes unevaluated criteria</div>
          </div>
          <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-500)', fontWeight: 600 }}>EVALUATION COMPLETENESS</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-slate-900)' }}>{coverage.avgConfidence}%</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)', marginTop: '2px' }}>Verified dossier records</div>
          </div>
        </div>
      </div>

      {/* Evidence Availability by Criterion */}
      <div className="eval-card">
        <div className="eval-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FileSearch size={16} className="text-indigo-600" />
            <h4>Evidence Availability by Criterion</h4>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Interview Follow-up Priority
          </span>
        </div>

        <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-600)', backgroundColor: '#f8fafc', padding: '0.625rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-slate-100)', lineHeight: 1.4 }}>
          <strong>Assessment Note:</strong> Criteria with sparse CV documentation represent opportunities for structured interview questions, not candidate inability.
        </div>

        <div className="difficulty-list">
          {evidenceAvailability.slice(0, 5).map((crit) => (
            <div key={crit.criteriaId} className="difficulty-item">
              <div className="difficulty-info">
                <span className="difficulty-title">{crit.criteriaTitle}</span>
                <span className="difficulty-category">
                  {crit.category} • Assessed across {crit.assessedCount} candidates
                </span>
              </div>
              <div
                className="difficulty-score-badge"
                style={{
                  backgroundColor: crit.unevidencedRate >= 30 ? '#fffbeb' : '#f0fdf4',
                  color: crit.unevidencedRate >= 30 ? '#b45309' : '#15803d',
                  border: crit.unevidencedRate >= 30 ? '1px solid #fde68a' : '1px solid #bbf7d0'
                }}
              >
                {crit.unevidencedRate >= 30
                  ? `Requires Interview Probe (${crit.unevidencedRate}% unevidenced)`
                  : `Well Documented (${100 - crit.unevidencedRate}% evidenced)`}
              </div>
            </div>
          ))}

          {evidenceAvailability.length === 0 && (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-slate-400)', fontSize: '0.875rem' }}>
              No criteria assessments recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
