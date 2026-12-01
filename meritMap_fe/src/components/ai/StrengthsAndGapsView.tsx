import React from 'react';
import { CheckCircle2, AlertTriangle, Info, Zap, HelpCircle } from 'lucide-react';
import { CandidateStrength, CandidateDevelopmentArea } from '../../services/ai/aiTypes';

interface StrengthsAndGapsViewProps {
  strengths: CandidateStrength[];
  developmentAreas: CandidateDevelopmentArea[];
}

export const StrengthsAndGapsView: React.FC<StrengthsAndGapsViewProps> = ({
  strengths,
  developmentAreas
}) => {
  return (
    <div className="strengths-gaps-grid">
      {/* Strengths Column */}
      <div className="eval-section-card strengths-column">
        <div className="eval-section-header">
          <div className="eval-section-title-wrap">
            <CheckCircle2 size={18} color="#10b981" />
            <h3 className="eval-section-title">Demonstrated Strengths</h3>
          </div>
          <span className="strength-count-badge">{strengths.length} Evidenced</span>
        </div>

        <div className="strengths-list">
          {strengths.map((str) => (
            <div key={str.id} className="strength-item-card">
              <div className="strength-item-header">
                <div className="strength-item-dot" />
                <h4 className="strength-item-title">{str.title}</h4>
                <span className="strength-category-tag">{str.category}</span>
              </div>
              <p className="strength-item-desc">{str.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Development & Investigation Areas Column */}
      <div className="eval-section-card gaps-column">
        <div className="eval-section-header">
          <div className="eval-section-title-wrap">
            <AlertTriangle size={18} color="#f59e0b" />
            <h3 className="eval-section-title">Areas for Interview Investigation</h3>
          </div>
          <span className="gap-count-badge">{developmentAreas.length} Areas</span>
        </div>

        {/* Essential Anti-Bias Notice */}
        <div className="gap-non-weakness-banner">
          <Info size={14} color="#6366f1" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            <strong>Evaluation Standard:</strong> Un-evidenced criteria are information gaps in the submitted document, <em>not confirmed candidate deficiencies</em>.
          </span>
        </div>

        <div className="gaps-list">
          {developmentAreas.length > 0 ? (
            developmentAreas.map((gap) => (
              <div key={gap.id} className="gap-item-card">
                <div className="gap-item-header">
                  <div className="gap-item-dot" />
                  <h4 className="gap-item-title">{gap.title}</h4>
                  <span className={`gap-type-tag gap-type-${gap.gapType.toLowerCase().replace(/\s+/g, '-')}`}>
                    {gap.gapType}
                  </span>
                </div>
                <p className="gap-item-desc">{gap.description}</p>
              </div>
            ))
          ) : (
            <div className="no-gaps-placeholder">
              <CheckCircle2 size={16} color="#10b981" />
              <span>Full evidence coverage across all position criteria without noticeable gaps.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
