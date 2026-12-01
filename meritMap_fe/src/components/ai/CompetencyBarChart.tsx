import React from 'react';
import { CriterionAssessment } from '../../services/ai/aiTypes';

interface CompetencyBarChartProps {
  assessments: CriterionAssessment[];
}

export const CompetencyBarChart: React.FC<CompetencyBarChartProps> = ({ assessments }) => {
  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'Excellent':
        return '#10b981'; // emerald
      case 'Good':
        return '#6366f1'; // violet
      case 'Partial':
        return '#f59e0b'; // amber
      case 'Not Evidenced':
      case 'Insufficient Information':
      default:
        return '#94a3b8'; // slate
    }
  };

  const getRatingWidth = (rating: string) => {
    switch (rating) {
      case 'Excellent':
        return '100%';
      case 'Good':
        return '80%';
      case 'Partial':
        return '60%';
      case 'Not Evidenced':
      case 'Insufficient Information':
      default:
        return '0%';
    }
  };

  return (
    <div className="competency-bars-container">
      {assessments.map((assessment) => {
        const rating = assessment.reviewerRatingOverride || assessment.rating;
        const color = getRatingColor(rating);
        const width = getRatingWidth(rating);
        const isScored = assessment.numericScore !== undefined && assessment.numericScore > 0;

        return (
          <div key={assessment.criterionId} className="competency-bar-row">
            <div className="competency-bar-header">
              <div className="competency-name-group">
                <span className="competency-name">{assessment.criterionName}</span>
                <span className="competency-weight-chip">{assessment.weight}% weight</span>
              </div>
              <div className="competency-rating-group">
                <span
                  className={`competency-rating-tag rating-${rating.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {rating}
                </span>
                <span className="competency-numeric-val">
                  {isScored ? `${assessment.numericScore} / 5` : 'Excluded'}
                </span>
              </div>
            </div>

            <div className="competency-track">
              {isScored ? (
                <div
                  className="competency-fill"
                  style={{
                    width,
                    backgroundColor: color
                  }}
                />
              ) : (
                <div className="competency-unscored-notice">
                  CV document does not provide sufficient data for this requirement
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
