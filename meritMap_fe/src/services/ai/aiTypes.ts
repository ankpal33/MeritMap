import { EvaluationCriterion, Candidate, Position } from '../../types';

export type EvaluationRating =
  | 'Excellent'
  | 'Good'
  | 'Partial'
  | 'Not Evidenced'
  | 'Insufficient Information';

export type EvaluationConfidence = 'High' | 'Medium' | 'Low';

export type QuestionCategory =
  | 'Technical'
  | 'Problem Solving'
  | 'Experience Validation'
  | 'Project Deep Dive'
  | 'Domain Knowledge'
  | 'Communication';

export interface EvidenceReference {
  id: string;
  exactQuote: string;
  sourceSection: string;
  sourceDocumentId?: string;
  startOffset?: number;
  endOffset?: number;
}

export interface CriterionAssessment {
  criterionId: string;
  criterionName: string;
  weight: number;
  rating: EvaluationRating;
  numericScore?: number; // 5 for Excellent, 4 for Good, 3 for Partial, undefined for Not Evidenced / Insufficient Info
  evidenceSummary: string;
  evidenceReferences: EvidenceReference[];
  confidence: EvaluationConfidence;
  reviewerNotes?: string;
  reviewerVerified?: boolean;
  reviewerRatingOverride?: EvaluationRating;
  reviewedBy?: string;
  reviewedAt?: string;
  isFlaggedIncorrect?: boolean;
}

export interface CandidateStrength {
  id: string;
  title: string;
  description: string;
  category: 'Technical' | 'Experience' | 'Project' | 'Achievement' | 'Qualification';
  associatedCriteria?: string[];
}

export interface CandidateDevelopmentArea {
  id: string;
  title: string;
  description: string;
  gapType: 'Partial Evidence' | 'Not Evidenced' | 'Verification Required' | 'Context Missing';
  associatedCriteria?: string[];
  isConfirmedWeakness: boolean; // Always false for missing info
}

export interface InterviewQuestion {
  id: string;
  question: string;
  category: QuestionCategory;
  criterionId?: string;
  criterionName?: string;
  rationale: string;
  strongAnswerIndicators: string[];
  followUpQuestion: string;
  saved: boolean;
  isCustom?: boolean;
}

export interface WeightedEvaluationMetrics {
  weightedScore: number | null; // 0-100 scale normalized from evaluated criteria, null if 0 evaluated
  rawScore: number | null; // 1-5 scale average, null if 0 evaluated
  isScoreAvailable: boolean;
  maxPossibleScore: number;
  totalCriteriaCount: number;
  evaluatedCriteriaCount: number;
  notEvaluatedCriteriaCount: number;
  totalRubricWeight: number;
  evaluatedRubricWeight: number;
  evidenceCoveragePercentage: number; // Primary: Weighted evidence coverage (evaluatedRubricWeight / totalRubricWeight * 100)
  countCoveragePercentage: number; // Secondary: Count-based coverage (evaluatedCriteriaCount / totalCriteriaCount * 100)
  ratingDistribution: {
    excellent: number;
    good: number;
    partial: number;
    notEvidenced: number;
    insufficientInfo: number;
  };
}

export interface ExecutiveSummary {
  overview: string;
  keyStrengthsSummary: string;
  evidenceGapsSummary: string;
  projectsHighlights: string;
  relevantExperienceYears: number;
}

export interface CandidateEvaluation {
  id: string;
  candidateId: string;
  candidateName: string;
  positionId: string;
  positionTitle: string;
  provider: string; // e.g. "MeritMap Demo AI Engine v4.0"
  evaluationVersion: number;
  positionCriteriaSnapshot: EvaluationCriterion[];
  executiveSummary: ExecutiveSummary;
  criterionAssessments: CriterionAssessment[];
  strengths: CandidateStrength[];
  developmentAreas: CandidateDevelopmentArea[];
  interviewQuestions: InterviewQuestion[];
  weightedScore: number | null;
  evidenceCoverage: number; // Weighted evidence coverage percentage
  metrics: WeightedEvaluationMetrics;
  status: 'Generated' | 'In Review' | 'Verified' | 'Outdated';
  generatedAt: string;
  updatedAt: string;
  isOutdated: boolean;
  outdatedReason?: string;
}

export interface EvaluationVersionHistory {
  id: string;
  evaluationId: string;
  candidateId: string;
  version: number;
  weightedScore: number | null;
  evidenceCoverage: number;
  generatedAt: string;
  provider: string;
  summary: string;
  evaluationSnapshot: CandidateEvaluation;
}

export interface AIProviderInterface {
  name: string;
  version: string;
  isDemo: boolean;
  generateEvaluation(
    candidate: Candidate,
    position: Position,
    rawCvText?: string
  ): Promise<CandidateEvaluation>;
  generateInterviewQuestions(
    candidate: Candidate,
    position: Position
  ): Promise<InterviewQuestion[]>;
  generateCopilotResponse(
    query: string,
    context: {
      candidate?: Candidate | null;
      position?: Position | null;
      evaluation?: CandidateEvaluation | null;
    }
  ): Promise<{
    text: string;
    citations?: string[];
    isDemo: boolean;
  }>;
}
