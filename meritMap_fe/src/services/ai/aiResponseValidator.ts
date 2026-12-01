import {
  CandidateEvaluation,
  CriterionAssessment,
  EvaluationRating,
  WeightedEvaluationMetrics
} from './aiTypes';

export class AIResponseValidator {
  /**
   * Rating score mapping based on MeritMap's transparent scoring model:
   * Excellent = 5
   * Good = 4
   * Partial = 3
   * Not Evidenced = Not Scored
   * Insufficient Information = Not Scored
   */
  public static getNumericScoreForRating(rating: EvaluationRating): number | undefined {
    switch (rating) {
      case 'Excellent':
        return 5;
      case 'Good':
        return 4;
      case 'Partial':
        return 3;
      case 'Not Evidenced':
      case 'Insufficient Information':
      default:
        return undefined;
    }
  }

  /**
   * Computes the normalized weighted score and evidence coverage metrics according to MeritMap audit standards:
   *
   * Scoring Formula:
   * (sum of rating × criterion weight / sum of evaluated criterion weights) × 100 / 5
   *
   * Coverage Formula (Primary - Weighted):
   * (sum of evaluated criterion weights / sum of all criterion weights) × 100
   *
   * Rules:
   * 1. Only numerically rated criteria (Excellent=5, Good=4, Partial=3) contribute to the score.
   * 2. Not Evidenced and Insufficient Information are completely excluded from score numerator & denominator.
   * 3. Zero evaluated criteria produces null (unavailable score), not zero.
   * 4. Missing criteria never penalize candidate with automatic zero.
   */
  public static calculateMetrics(assessments: CriterionAssessment[]): WeightedEvaluationMetrics {
    const totalCriteriaCount = assessments.length;
    let evaluatedCriteriaCount = 0;
    let notEvaluatedCriteriaCount = 0;

    let weightedSum = 0;
    let evaluatedWeightTotal = 0;
    let totalRubricWeight = 0;
    let rawScoreSum = 0;

    const ratingDistribution = {
      excellent: 0,
      good: 0,
      partial: 0,
      notEvidenced: 0,
      insufficientInfo: 0
    };

    assessments.forEach((assessment) => {
      const rating = assessment.reviewerRatingOverride || assessment.rating;
      const weight = assessment.weight > 0 ? assessment.weight : 20;
      totalRubricWeight += weight;

      switch (rating) {
        case 'Excellent':
          ratingDistribution.excellent += 1;
          break;
        case 'Good':
          ratingDistribution.good += 1;
          break;
        case 'Partial':
          ratingDistribution.partial += 1;
          break;
        case 'Not Evidenced':
          ratingDistribution.notEvidenced += 1;
          break;
        case 'Insufficient Information':
          ratingDistribution.insufficientInfo += 1;
          break;
      }

      const numScore = this.getNumericScoreForRating(rating);
      if (numScore !== undefined) {
        evaluatedCriteriaCount += 1;
        weightedSum += numScore * weight;
        evaluatedWeightTotal += weight;
        rawScoreSum += numScore;
      } else {
        notEvaluatedCriteriaCount += 1;
      }
    });

    // Score availability & normalized score calculation
    const isScoreAvailable = evaluatedWeightTotal > 0 && evaluatedCriteriaCount > 0;
    let weightedScore: number | null = null;
    let rawScore: number | null = null;

    if (isScoreAvailable) {
      // (sum of rating * weight / sum of evaluated weights) * 100 / 5
      const avgScoreOn5 = weightedSum / evaluatedWeightTotal;
      weightedScore = Math.round((avgScoreOn5 / 5) * 100);
      rawScore = parseFloat(avgScoreOn5.toFixed(1));
    }

    // Primary: Weighted evidence coverage = (evaluated weights / total weights) * 100
    const evidenceCoveragePercentage =
      totalRubricWeight > 0
        ? Math.round((evaluatedWeightTotal / totalRubricWeight) * 100)
        : 0;

    // Secondary: Count-based evidence coverage = (evaluated count / total count) * 100
    const countCoveragePercentage =
      totalCriteriaCount > 0
        ? Math.round((evaluatedCriteriaCount / totalCriteriaCount) * 100)
        : 0;

    return {
      weightedScore,
      rawScore,
      isScoreAvailable,
      maxPossibleScore: 100,
      totalCriteriaCount,
      evaluatedCriteriaCount,
      notEvaluatedCriteriaCount,
      totalRubricWeight,
      evaluatedRubricWeight: evaluatedWeightTotal,
      evidenceCoveragePercentage,
      countCoveragePercentage,
      ratingDistribution
    };
  }

  /**
   * Validates and sanitizes a CandidateEvaluation object
   */
  public static validateEvaluation(evalObj: CandidateEvaluation): CandidateEvaluation {
    if (!evalObj.id || !evalObj.candidateId || !evalObj.positionId) {
      throw new Error('Invalid Evaluation: missing core identifiers.');
    }

    // Recalculate metrics to guarantee mathematical integrity
    const metrics = this.calculateMetrics(evalObj.criterionAssessments || []);

    return {
      ...evalObj,
      weightedScore: metrics.weightedScore,
      evidenceCoverage: metrics.evidenceCoveragePercentage,
      metrics
    };
  }
}
