export type DecisionStatus =
  | 'Proceed'
  | 'Request Further Evidence'
  | 'Additional Interview Required'
  | 'Hold'
  | 'Not Proceeding'
  | 'advance_to_next_stage'
  | 'extend_offer'
  | 'hold_for_comparison'
  | 'reject';

export type GapType =
  | 'unassessed_mandatory_criterion'
  | 'insufficient_cv_evidence'
  | 'missing_interview_feedback'
  | 'unverified_candidate_claim'
  | 'stale_ai_evaluation'
  | 'evaluator_rating_divergence'
  | 'unassessed_criteria'
  | 'insufficient_evidence'
  | 'unverified_claim'
  | 'divergent_evaluations'
  | 'contradictory_signal';

export interface EvidenceGapItem {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateAvatar?: string;
  positionId: string;
  positionTitle: string;
  criterionId?: string;
  criterionName?: string;
  title?: string;
  description?: string;
  recommendation?: string;
  gapType?: GapType;
  category?: 'unassessed_criteria' | 'insufficient_evidence' | 'unverified_claim' | 'divergent_evaluations' | 'contradictory_signal' | string;
  severity: 'High' | 'Medium' | 'Low' | 'high' | 'medium' | 'low';
  explanation?: string;
  suggestedNextAction?: string;
  status: 'Open' | 'Resolved' | 'Dismissed' | 'open' | 'in_review' | 'addressed' | 'dismissed';
  createdAt: string;
}

export interface RecruiterDecisionRecord {
  id: string;
  candidateId: string;
  candidateName: string;
  positionId: string;
  positionTitle: string;
  decision?: DecisionStatus;
  decisionOutcome?: 'advance_to_next_stage' | 'extend_offer' | 'hold_for_comparison' | 'reject' | DecisionStatus;
  recruiterName?: string;
  decidedBy?: string;
  decisionNotes?: string;
  rationaleNotes?: string;
  levelingNotes?: string;
  strengthsSummary?: string;
  concernsSummary?: string;
  confidenceScore?: number;
  readinessState?: string;
  addressedGapsCount?: number;
  decidedAt: string;
  nextSteps?: string[];
}

export interface RecruiterDecisionPrepPacket {
  candidateId: string;
  candidateName: string;
  positionId: string;
  positionTitle: string;
  overallReadinessScore: number;
  readinessStatus: 'ready_for_decision' | 'caution_gaps_exist' | 'insufficient_evidence';
  scorecardCoverage: number;
  evaluatedCriteriaCount: number;
  openGapsCount: number;
  recommendedAction: string;
  missingEvidenceCriteria: string[];
}
