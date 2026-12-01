/**
 * ============================================================================
 * PHASE 7: ADVANCED AI COPILOT & HIRING ANALYTICS
 * Type Definitions & Domain Models
 * ============================================================================
 */

export type CopilotContextType =
  | 'global'
  | 'position'
  | 'candidate'
  | 'interview'
  | 'comparison'
  | 'analytics';

export type EvidenceSourceType =
  | 'cv_extracted'
  | 'candidate_provided'
  | 'candidate_edited'
  | 'recruiter_verified'
  | 'interview_scorecard'
  | 'interview_notes'
  | 'resume'
  | 'candidate_portal'
  | 'calibration_debrief'
  | 'recruiter_calibration';

export interface EvidenceReference {
  id: string;
  candidateId: string;
  candidateName: string;
  recordId: string;
  sourceType: EvidenceSourceType;
  criterionId?: string;
  criterionName?: string;
  sourceTitle?: string;
  claim?: string;
  excerpt?: string;
  isVerified?: boolean;
  confidence?: number;
  snippet: string;
  navigationUrl?: string;
}

export interface CopilotMessage {
  id: string;
  sender: 'user' | 'copilot' | 'assistant';
  content: string;
  timestamp: string;
  contextType: CopilotContextType;
  contextId?: string;
  contextTitle?: string;
  evidenceReferences?: EvidenceReference[];
  limitations?: string[];
  suggestedNextActions?: string[];
  suggestedFollowups?: string[];
  userFeedback?: 'helpful' | 'unhelpful';
  feedbackRating?: 'positive' | 'negative';
}

export interface CopilotConversation {
  id: string;
  title: string;
  contextType: CopilotContextType;
  contextId?: string;
  contextTitle?: string;
  context?: CopilotContextPayload;
  messages: CopilotMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface CopilotContextPayload {
  scope?: CopilotContextType;
  contextType?: CopilotContextType;
  contextId?: string;
  candidateId?: string;
  candidateName?: string;
  positionId?: string;
  positionTitle?: string;
  interviewId?: string;
  comparisonCandidateIds?: string[];
  suggestedQueries?: string[];
}
