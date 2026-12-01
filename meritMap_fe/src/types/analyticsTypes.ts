export interface AnalyticsOverviewMetrics {
  totalPositions: number;
  activePositions: number;
  totalCandidates: number;
  candidatesInEvaluation: number;
  scheduledInterviews: number;
  completedInterviews: number;
  pendingScorecards: number;
  completedEvaluations: number;
  averageEvidenceCoverage: number;
  averageWeightedScore: number;
  /** Explanatory scope descriptor ensuring scores from different rubrics are not combined misleadingly */
  scoreAggregationScope: 'position_specific' | 'normalized_cross_role_aggregate';
}

export type HiringOverviewMetrics = {
  totalCandidates: number;
  activePositions: number;
  avgFitScore: number;
  offerAcceptanceRate: number;
  hiresCount: number;
  avgTimeToHireDays: number;
};

export interface PipelineStageMetric {
  stage: string;
  count: number;
  percentageOfTotal: number;
  conversionFromPrevious: number | null;
  color: string;
  description: string;
}

export interface PipelineFunnelMetric {
  stage: 'applied' | 'screening' | 'shortlisted' | 'interviewing' | 'offer_extended' | 'hired' | string;
  stageLabel: string;
  count: number;
  conversionRateFromPrevious: number;
  dropoffCount: number;
  dropoffRate: number;
  avgDaysInStage: number;
}

export interface PositionAnalyticsMetric {
  positionId: string;
  positionTitle: string;
  department: string;
  candidateCount: number;
  interviewingCount: number;
  evaluatedCount: number;
  avgCoverage: number;
  avgScore: number;
  status: string;
}

export interface PositionPerformanceMetric {
  positionId: string;
  title: string;
  department: string;
  totalCandidates: number;
  avgScore: number;
  passThroughRate: number;
  activeInterviews: number;
  openEvidenceGaps: number;
  status: 'active' | 'closed' | 'draft' | string;
}

export interface EvaluationCoverageDistribution {
  totalAssessed: number;
  avgScore: number;
  avgConfidence: number;
  scoreTiers: {
    strongFit: number;
    proficient: number;
    moderate: number;
    developing: number;
  };
}

/**
 * Criterion Evidence Availability Metric
 * Measures documentation availability in candidate materials, NOT candidate competence or ability.
 */
export interface CriterionEvidenceAvailabilityMetric {
  criteriaId: string;
  criteriaTitle: string;
  category: string;
  evidenceAvailabilityRate: number; // Percentage of assessed candidates who have verified/partial documentation
  unevidencedRate: number; // Percentage requiring further assessment during interviews
  assessedCount: number;
}

// Backward compatibility alias
export type CriteriaDifficultyRanking = CriterionEvidenceAvailabilityMetric;

export interface InterviewPerformanceMetrics {
  totalScheduled: number;
  completedInterviews: number;
  completionRate: number;
  calibratedDebriefs: number;
  calibrationRate: number;
  avgScoreVariance: number;
  interviewerBreakdown: {
    name: string;
    interviewsCount: number;
    scorecardsSubmitted: number;
    avgTurnaroundHours: number;
  }[];
}

export interface EvaluationAnalyticsSummary {
  coverageDistribution: { label: string; count: number; percentage: number; color: string }[];
  criteriaEvidenceAvailability: {
    criterionName: string;
    positionTitle: string;
    insufficientCount: number;
    notEvidencedCount: number;
    evaluatedCount: number;
    unevidencedRate: number;
  }[];
  // Backward compatibility alias
  criteriaDifficultyRanking?: {
    criterionName: string;
    positionTitle: string;
    insufficientCount: number;
    notEvidencedCount: number;
    evaluatedCount: number;
    gapRate: number;
  }[];
  freshnessDistribution: { label: string; count: number; color: string }[];
  staleCandidatesCount: number;
}

export interface InterviewAnalyticsSummary {
  interviewsByRound: { round: string; count: number; color: string }[];
  upcomingVsCompleted: { upcoming: number; completed: number; inProgress: number; cancelled: number };
  scorecardCompletionRate: number;
  evaluatorParticipation: {
    name: string;
    role: string;
    assignedCount: number;
    submittedCount: number;
    completionRate: number;
  }[];
  ratingDistribution: { rating: number; count: number; percentage: number; color: string }[];
  divergenceRate: number;
  divergentInterviewsCount: number;
}

export interface AnalyticsFilterOptions {
  positionId: string; // 'All' or specific pos ID
  timeframe?: string; // 'All Time' | 'Last 30 Days' | 'Last 90 Days'
  department?: string; // 'All' or dept name
}
