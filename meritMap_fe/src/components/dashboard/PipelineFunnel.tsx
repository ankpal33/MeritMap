import React from 'react';
import { Sparkles, Layers, ArrowRight } from 'lucide-react';
import { pipelineStages } from '../../services/mockData';

export const PipelineFunnel: React.FC = () => {
  return (
    <div className="pipeline-section-card">
      <div className="pipeline-header">
        <div className="card-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Layers size={18} color="#6366f1" />
            <h3 className="card-title">Hiring Pipeline Dynamics</h3>
          </div>
          <p className="card-subtitle">Real-time throughput from initial application to final offer decision</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '12px', color: '#6366f1', fontWeight: 600 }}>
          <Sparkles size={14} />
          <span>AI Assisted Screening Active</span>
        </div>
      </div>

      <div className="pipeline-stages-grid">
        {pipelineStages.map((stage, idx) => (
          <div key={stage.id} className="pipeline-stage-card">
            <div className="pipeline-stage-top">
              <span className="pipeline-stage-name">{stage.name}</span>
              <span
                className="pipeline-stage-indicator"
                style={{ backgroundColor: stage.accentColor }}
              />
            </div>

            <div className="pipeline-stage-count">
              {stage.count}
            </div>

            <div className="pipeline-progress-bar">
              <div
                className="pipeline-progress-fill"
                style={{
                  width: `${stage.percentage}%`,
                  backgroundColor: stage.accentColor
                }}
              />
            </div>

            <div className="pipeline-stage-subtext">
              <span>{stage.trend}</span>
              {idx < pipelineStages.length - 1 && (
                <ArrowRight size={12} color="#cbd5e1" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
