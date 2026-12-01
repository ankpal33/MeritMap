import React from 'react';
import {
  Users,
  Sparkles,
  FileCheck,
  Calendar,
  Award,
  ArrowDownRight,
  TrendingDown,
  Clock
} from 'lucide-react';
import { PipelineFunnelMetric } from '../../types';

interface PipelineFunnelChartProps {
  funnelData: PipelineFunnelMetric[];
  totalCandidates: number;
}

export const PipelineFunnelChart: React.FC<PipelineFunnelChartProps> = ({
  funnelData,
  totalCandidates
}) => {
  const getStageColor = (stage: PipelineFunnelMetric['stage']) => {
    switch (stage) {
      case 'applied':
        return '#6366f1';
      case 'screening':
        return '#8b5cf6';
      case 'shortlisted':
        return '#3b82f6';
      case 'interviewing':
        return '#10b981';
      case 'offer_extended':
        return '#f59e0b';
      case 'hired':
        return '#059669';
      default:
        return '#64748b';
    }
  };

  const getStageIcon = (stage: PipelineFunnelMetric['stage']) => {
    switch (stage) {
      case 'applied':
        return <Users size={16} />;
      case 'screening':
        return <Sparkles size={16} />;
      case 'shortlisted':
        return <FileCheck size={16} />;
      case 'interviewing':
        return <Calendar size={16} />;
      case 'offer_extended':
      case 'hired':
        return <Award size={16} />;
      default:
        return <Users size={16} />;
    }
  };

  const maxCount = totalCandidates || Math.max(...funnelData.map(d => d.count), 1);

  return (
    <div className="funnel-container">
      <div className="funnel-header">
        <div className="funnel-header-info">
          <h3>Recruitment Pipeline Conversion Funnel</h3>
          <p>End-to-end stage volume, pass-through rates, and average time-in-stage</p>
        </div>
      </div>

      <div className="funnel-stages-list">
        {funnelData.map((stage, idx) => {
          const widthPct = Math.max(Math.round((stage.count / maxCount) * 100), 10);
          const stageColor = getStageColor(stage.stage);

          return (
            <div key={stage.stage} className="funnel-stage-row">
              <div className="funnel-stage-meta">
                <div className="funnel-stage-name">
                  <span style={{ color: stageColor }}>{getStageIcon(stage.stage)}</span>
                  <span>{stage.stageLabel}</span>
                </div>
                <div className="funnel-stage-count">
                  {stage.count} candidates ({stage.conversionRateFromPrevious}%)
                </div>
              </div>

              <div className="funnel-stage-bar-bg">
                <div
                  className="funnel-stage-bar-fill"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: stageColor
                  }}
                >
                  <span>{stage.count}</span>
                </div>
              </div>

              <div className="funnel-stage-dropoff">
                <div className="funnel-time-item" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} />
                  <span>Avg {stage.avgDaysInStage} days</span>
                </div>
                {stage.dropoffCount > 0 && idx < funnelData.length - 1 && (
                  <div className="funnel-dropoff-badge" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <TrendingDown size={12} />
                    <span>Drop-off: {stage.dropoffCount} ({stage.dropoffRate}%)</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
