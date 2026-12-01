import React from 'react';
import { CriterionAssessment } from '../../services/ai/aiTypes';

interface CompetencyRadarChartProps {
  assessments: CriterionAssessment[];
  size?: number;
}

export const CompetencyRadarChart: React.FC<CompetencyRadarChartProps> = ({
  assessments,
  size = 280
}) => {
  // Only plot criteria that have numeric scores (Excellent=5, Good=4, Partial=3)
  // Unevidenced/Insufficient info are not plotted as 0 to avoid false negative distortions
  const validItems = assessments.filter(
    (a) => a.numericScore !== undefined && a.numericScore > 0
  );

  if (validItems.length < 3) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: `${size}px`,
          padding: '1rem',
          textAlign: 'center',
          backgroundColor: '#f8fafc',
          borderRadius: '12px',
          border: '1px dashed #cbd5e1'
        }}
      >
        <span style={{ fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
          Radar Visualization Requires ≥3 Evidenced Criteria
        </span>
        <span style={{ fontSize: '11px', color: '#94a3b8', maxWidth: '240px' }}>
          Currently {validItems.length} criteria have verifiable evidence. See competency breakdown below.
        </span>
      </div>
    );
  }

  const center = size / 2;
  const radius = (size - 64) / 2;
  const totalAxes = validItems.length;
  const angleStep = (Math.PI * 2) / totalAxes;

  // Levels (1 to 5)
  const levels = [1, 2, 3, 4, 5];

  // Helper to compute coordinates
  const getCoordinates = (index: number, value: number) => {
    const angle = index * angleStep - Math.PI / 2;
    const r = (value / 5) * radius;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle)
    };
  };

  // Generate polygon points for candidate scores
  const polygonPoints = validItems
    .map((item, idx) => {
      const score = item.numericScore || 3;
      const { x, y } = getCoordinates(idx, score);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background concentric polygons */}
        {levels.map((level) => {
          const points = Array.from({ length: totalAxes })
            .map((_, i) => {
              const { x, y } = getCoordinates(i, level);
              return `${x},${y}`;
            })
            .join(' ');

          return (
            <polygon
              key={`level_${level}`}
              points={points}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth={level === 5 ? 1.5 : 1}
              strokeDasharray={level % 2 === 1 ? '3 3' : undefined}
            />
          );
        })}

        {/* Radial Axis lines */}
        {validItems.map((_, i) => {
          const { x, y } = getCoordinates(i, 5);
          return (
            <line
              key={`axis_${i}`}
              x1={center}
              y1={center}
              x2={x}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth={1}
            />
          );
        })}

        {/* Data polygon */}
        <polygon
          points={polygonPoints}
          fill="rgba(99, 102, 241, 0.18)"
          stroke="#6366f1"
          strokeWidth={2.5}
        />

        {/* Data points */}
        {validItems.map((item, i) => {
          const score = item.numericScore || 3;
          const { x, y } = getCoordinates(i, score);
          return (
            <g key={`point_${i}`}>
              <circle
                cx={x}
                cy={y}
                r={4}
                fill="#ffffff"
                stroke="#6366f1"
                strokeWidth={2}
              />
            </g>
          );
        })}

        {/* Axis Labels */}
        {validItems.map((item, i) => {
          const angle = i * angleStep - Math.PI / 2;
          const labelRadius = radius + 18;
          const lx = center + labelRadius * Math.cos(angle);
          const ly = center + labelRadius * Math.sin(angle);

          // Truncate label for neatness
          const label = item.criterionName.length > 14
            ? `${item.criterionName.slice(0, 12)}…`
            : item.criterionName;

          return (
            <text
              key={`label_${i}`}
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={10}
              fontWeight={600}
              fill="#475569"
            >
              {label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};
