import React from 'react';
import {
  InterviewStatus,
  InterviewRound,
  OverallRecommendation,
  ScorecardRating
} from '../../types';

interface StatusBadgeProps {
  status: InterviewStatus;
  size?: 'sm' | 'md';
}

export const InterviewStatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const getStyle = () => {
    switch (status) {
      case 'Scheduled':
        return { bg: '#e0e7ff', color: '#4338ca', border: '#c7d2fe' };
      case 'In Progress':
        return { bg: '#fef3c7', color: '#b45309', border: '#fde68a' };
      case 'Completed':
        return { bg: '#d1fae5', color: '#047857', border: '#a7f3d0' };
      case 'Cancelled':
        return { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca' };
      case 'Draft':
      default:
        return { bg: '#f1f5f9', color: '#475569', border: '#e2e8f0' };
    }
  };

  const style = getStyle();
  const padding = size === 'sm' ? '2px 8px' : '4px 12px';
  const fontSize = size === 'sm' ? '11px' : '12px';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding,
        fontSize,
        fontWeight: 600,
        borderRadius: '9999px',
        backgroundColor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
        whiteSpace: 'nowrap'
      }}
    >
      {status}
    </span>
  );
};

interface RoundBadgeProps {
  round: InterviewRound;
  customName?: string;
}

export const InterviewRoundBadge: React.FC<RoundBadgeProps> = ({ round, customName }) => {
  const getStyle = () => {
    switch (round) {
      case 'Screening':
        return { bg: '#f3e8ff', color: '#6b21a8' };
      case 'Technical Interview':
        return { bg: '#e0f2fe', color: '#0369a1' };
      case 'System Design':
        return { bg: '#ede9fe', color: '#5b21b6' };
      case 'Managerial Interview':
        return { bg: '#fef3c7', color: '#92400e' };
      case 'Cultural and Collaboration Discussion':
        return { bg: '#ecfdf5', color: '#065f46' };
      case 'Final Interview':
        return { bg: '#ffe4e6', color: '#9f1239' };
      case 'Custom Round':
      default:
        return { bg: '#f1f5f9', color: '#334155' };
    }
  };

  const style = getStyle();

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        fontSize: '11px',
        fontWeight: 600,
        borderRadius: '4px',
        backgroundColor: style.bg,
        color: style.color
      }}
    >
      {customName || round}
    </span>
  );
};

interface RecommendationBadgeProps {
  recommendation: OverallRecommendation | string | null;
  size?: 'sm' | 'md';
}

export const RecommendationBadge: React.FC<RecommendationBadgeProps> = ({
  recommendation,
  size = 'sm'
}) => {
  if (!recommendation) {
    return (
      <span
        style={{
          display: 'inline-flex',
          padding: '2px 8px',
          fontSize: '11px',
          color: '#94a3b8',
          background: '#f8fafc',
          borderRadius: '4px',
          border: '1px solid #e2e8f0'
        }}
      >
        Pending
      </span>
    );
  }

  const getStyle = () => {
    switch (recommendation) {
      case 'Strong Hire':
        return { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' };
      case 'Hire':
        return { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' };
      case 'Neutral / Leaning':
      case 'Neutral':
        return { bg: '#fefce8', color: '#a16207', border: '#fef08a' };
      case 'No Hire':
        return { bg: '#fff1f2', color: '#be123c', border: '#fecdd3' };
      case 'Strong No Hire':
        return { bg: '#fef2f2', color: '#991b1b', border: '#fecaca' };
      default:
        return { bg: '#f1f5f9', color: '#475569', border: '#e2e8f0' };
    }
  };

  const style = getStyle();
  const fontSize = size === 'sm' ? '11px' : '12px';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        fontSize,
        fontWeight: 600,
        borderRadius: '4px',
        backgroundColor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`
      }}
    >
      {recommendation}
    </span>
  );
};

interface ScoreRatingPillProps {
  rating: ScorecardRating;
}

export const ScoreRatingPill: React.FC<ScoreRatingPillProps> = ({ rating }) => {
  if (rating === 'Not Assessed') {
    return (
      <span style={{ fontSize: '11px', color: '#94a3b8', background: '#f8fafc', padding: '2px 6px', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
        Not Assessed
      </span>
    );
  }

  const getColor = (r: number) => {
    if (r >= 5) return { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' };
    if (r >= 4) return { bg: '#eef2ff', text: '#4338ca', border: '#c7d2fe' };
    if (r >= 3) return { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' };
    if (r >= 2) return { bg: '#fff7ed', text: '#c2410c', border: '#fed7aa' };
    return { bg: '#fef2f2', text: '#b91c1c', border: '#fecaca' };
  };

  const c = getColor(rating);

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '2px',
        fontSize: '11.5px',
        fontWeight: 700,
        padding: '2px 7px',
        borderRadius: '4px',
        backgroundColor: c.bg,
        color: c.text,
        border: `1px solid ${c.border}`
      }}
    >
      <span>{rating}</span>
      <span style={{ fontSize: '10px', opacity: 0.7 }}>/ 5</span>
    </span>
  );
};
