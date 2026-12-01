import { Position, Candidate, EvaluationCriterion } from './index';

export type InvitationStatus =
  | 'Draft'
  | 'Invited'
  | 'Viewed'
  | 'In Progress'
  | 'Submitted'
  | 'Expired'
  | 'Revoked';

export type ProvenanceSource =
  | 'cv_extracted'
  | 'candidate_provided'
  | 'candidate_edited'
  | 'recruiter_verified';

export type ReviewDecision = 'Pending' | 'Accepted' | 'Rejected' | 'Verified';

export interface CandidateFieldProvenance {
  fieldKey: string;
  source: ProvenanceSource;
  originalExtractedValue?: any;
  currentValue: any;
  lastUpdated: string;
  reviewStatus: ReviewDecision;
  recruiterNotes?: string;
}

export interface CandidateInvitation {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  positionId: string;
  positionTitle: string;
  positionDepartment: string;
  customMessage?: string;
  status: InvitationStatus;
  invitedAt: string;
  expiresAt: string;
  submittedAt?: string;
  viewedAt?: string;
  createdBy: string;
  portalUrl: string;
}

export interface CandidateExperienceSubmission {
  id: string;
  company: string;
  designation: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  location?: string;
  responsibilities: string[];
  achievements?: string[];
  technologies?: string[];
  provenance: ProvenanceSource;
  reviewStatus: ReviewDecision;
  originalValue?: any;
}

export interface CandidateProjectSubmission {
  id: string;
  name: string;
  role: string;
  description: string;
  technologies: string[];
  individualContribution?: string;
  outcomes?: string;
  projectUrl?: string;
  provenance: ProvenanceSource;
  reviewStatus: ReviewDecision;
}

export interface CandidateSkillSubmission {
  id: string;
  name: string;
  category: 'Technical' | 'Tools & Frameworks' | 'Soft Skills' | 'Domain';
  yearsOfExperience?: number;
  contextWhereUsed?: string;
  isSelfReported: boolean;
  provenance: ProvenanceSource;
  reviewStatus: ReviewDecision;
}

export interface CandidateEducationSubmission {
  id: string;
  institution: string;
  qualification: string;
  specialization: string;
  graduationYear: string;
  provenance: ProvenanceSource;
  reviewStatus: ReviewDecision;
}

export interface CandidateQuestion {
  id: string;
  positionId: string;
  criterionId?: string;
  criterionName?: string;
  questionText: string;
  rationale: string;
  answerType: 'short_text' | 'long_text' | 'yes_no' | 'url';
  isRequired: boolean;
}

export interface CandidateQuestionResponse {
  questionId: string;
  questionText: string;
  criterionId?: string;
  criterionName?: string;
  answer: string;
  submittedAt: string;
}

export interface CandidateProfileSubmission {
  id: string;
  invitationId: string;
  candidateId: string;
  positionId: string;
  positionTitle: string;
  onboardingMethod: 'cv_upload' | 'manual_entry';
  personalDetails: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    currentDesignation: string;
    totalExperience: number;
    professionalSummary: string;
    linkedInUrl?: string;
    portfolioUrl?: string;
  };
  provenanceMap: Record<string, CandidateFieldProvenance>;
  experiences: CandidateExperienceSubmission[];
  projects: CandidateProjectSubmission[];
  skills: CandidateSkillSubmission[];
  education: CandidateEducationSubmission[];
  certifications: string[];
  questionResponses: CandidateQuestionResponse[];
  status: 'Draft' | 'Submitted' | 'In Review' | 'Reviewed';
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
  cvDiscarded: boolean; // Confirmation of temporary CV binary disposal
  cvDiscardedAt?: string;
}

export interface CandidateSubmissionReview {
  id: string;
  submissionId: string;
  candidateId: string;
  reviewedBy: string;
  reviewedAt: string;
  overallNotes: string;
  status: 'Pending' | 'Approved' | 'Requires Changes';
  fieldDecisions: Record<string, { status: 'Accepted' | 'Rejected'; notes?: string }>;
}
