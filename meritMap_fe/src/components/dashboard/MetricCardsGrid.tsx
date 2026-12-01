import React from 'react';
import { summaryMetrics } from '../../services/mockData';
import { MetricCard } from '../common/MetricCard';

export const MetricCardsGrid: React.FC = () => {
  return (
    <div className="metrics-grid">
      {summaryMetrics.map((metric) => (
        <MetricCard key={metric.id} metric={metric} />
      ))}
    </div>
  );
};
