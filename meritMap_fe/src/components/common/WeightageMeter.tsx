import React from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Percent } from 'lucide-react';
import { EvaluationCriterion } from '../../types';

interface WeightageMeterProps {
  criteria: EvaluationCriterion[];
  showLegend?: boolean;
}

const SEGMENT_COLORS = [
  '#6366f1', // Indigo / Primary
  '#38bdf8', // Sky Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#14b8a6', // Teal
  '#f97316'  // Orange
];

export const WeightageMeter: React.FC<WeightageMeterProps> = ({ criteria, showLegend = true }) => {
  const totalWeight = criteria.reduce((sum, c) => sum + (Number(c.weight) || 0), 0);
  const remaining = 100 - totalWeight;

  const isExact = totalWeight === 100;
  const isUnder = totalWeight < 100;
  const isOver = totalWeight > 100;

  return (
    <div className={`weightage-meter-box ${isExact ? 'is-valid' : isOver ? 'is-overflow' : 'is-under'}`}>
      <div className="weightage-meter-header">
        <div className="weightage-title-group">
          <div className="weightage-icon-badge">
            <Percent size={14} />
          </div>
          <div>
            <span className="weightage-title">Weightage Allocation</span>
            <span className="weightage-subtitle">All criteria weights must total exactly 100%</span>
          </div>
        </div>

        <div className="weightage-status-badge">
          {isExact && (
            <span className="weight-status-pill success">
              <CheckCircle2 size={14} />
              <span>100% Allocated (Ready)</span>
            </span>
          )}
          {isUnder && (
            <span className="weight-status-pill warning">
              <AlertTriangle size={14} />
              <span>{totalWeight}% Allocated ({remaining}% Remaining)</span>
            </span>
          )}
          {isOver && (
            <span className="weight-status-pill danger">
              <AlertCircle size={14} />
              <span>{totalWeight}% Allocated ({Math.abs(remaining)}% Excess)</span>
            </span>
          )}
        </div>
      </div>

      {/* Segmented Distribution Bar */}
      <div className="weightage-bar-track">
        {criteria.map((c, idx) => {
          const widthPct = Math.max(0, Number(c.weight) || 0);
          if (widthPct === 0) return null;
          const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];

          return (
            <div
              key={c.id || idx}
              className="weightage-bar-segment"
              style={{
                width: `${(widthPct / (totalWeight > 100 ? totalWeight : 100)) * 100}%`,
                backgroundColor: color
              }}
              title={`${c.name}: ${c.weight}%`}
            >
              {widthPct >= 10 && <span className="segment-label">{c.weight}%</span>}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      {showLegend && criteria.length > 0 && (
        <div className="weightage-legend-grid">
          {criteria.map((c, idx) => {
            const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
            return (
              <div key={c.id || idx} className="weightage-legend-item">
                <span className="legend-dot" style={{ backgroundColor: color }} />
                <span className="legend-name text-truncate" title={c.name}>{c.name}</span>
                <span className="legend-weight">{c.weight}%</span>
                {c.mandatory && <span className="legend-mandatory-tag">Required</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
