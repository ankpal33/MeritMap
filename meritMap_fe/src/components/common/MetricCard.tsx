import React from 'react';
import { Briefcase, Users, CalendarCheck, Clock, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { SummaryMetric } from '../../types';

interface MetricCardProps {
  metric: SummaryMetric;
}

export const MetricCard: React.FC<MetricCardProps> = ({ metric }) => {
  const getIcon = (name: string) => {
    switch (name) {
      case 'Briefcase':
        return <Briefcase size={20} />;
      case 'Users':
        return <Users size={20} />;
      case 'CalendarCheck':
        return <CalendarCheck size={20} />;
      case 'Clock':
        return <Clock size={20} />;
      default:
        return <Briefcase size={20} />;
    }
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'neutral') => {
    if (trend === 'up') return <ArrowUpRight size={13} />;
    if (trend === 'down') return <ArrowDownRight size={13} />;
    return <Minus size={13} />;
  };

  return (
    <div className="metric-card">
      <div className="metric-card-header">
        <span className="metric-card-label">{metric.label}</span>
        <div className="metric-card-icon-wrapper">
          {getIcon(metric.iconName)}
        </div>
      </div>

      <div className="metric-card-value-row">
        <span className="metric-card-value">{metric.value}</span>
        <span className={`metric-card-trend-badge metric-trend-${metric.trend}`}>
          {getTrendIcon(metric.trend)}
          {metric.change}
        </span>
      </div>

      {metric.secondaryInfo && (
        <div className="metric-card-footer">
          <span>{metric.secondaryInfo}</span>
        </div>
      )}
    </div>
  );
};
