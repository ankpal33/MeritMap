export type PositionStatus = 'Draft' | 'Open' | 'Paused' | 'Closed' | 'Active' | 'Reviewing' | 'Final Interviews' | 'On Hold';

export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship';

export type WorkplaceType = 'On-site' | 'Hybrid' | 'Remote';

export interface EvaluationCriterion {
  id: string;
  name: string;
  description: string;
  weight: number;
  mandatory: boolean;
  evidenceGuidance: string;
  order: number;
}

export interface HiringManager {
  name: string;
  email?: string;
  role?: string;
  avatar?: string;
}

export interface Position {
  id: string;
  title: string;
  department: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  location: string;
  minExperience: number;
  maxExperience: number;
  vacancies: number;
  hiringManager: HiringManager;
  description: string;
  summary: string;
  responsibilities: string[];
  qualifications: string[];
  preferredQualifications: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  evaluationCriteria: EvaluationCriterion[];
  status: PositionStatus;
  candidatesCount: number;
  interviewingCount: number;
  createdAt: string;
  updatedAt: string;
  type?: string;
  experienceLevel?: string;
  lastUpdated?: string;
}

// ============================================================================
// PHASE 3: CANDIDATE MANAGEMENT & CV INTELLIGENCE DATA MODELS
// ============================================================================

export type ApplicationStatus =
  | 'New'
  | 'CV Review'
  | 'Shortlisted'
  | 'Interviewing'
  | 'Decision Pending'
  | 'Selected'
  | 'Rejected'
  | 'Withdrawn';

export type CVProcessingStatus =
  | 'Pending'
  | 'Processing'
  | 'Completed'
  | 'Failed'
  | 'Manual';

export type VerificationStatus =
  | 'Unverified'
  | 'Needs Review'
  | 'Verified';

export type InformationState =
  | 'Extracted'
  | 'Not provided'
  | 'Needs review'
  | 'Manual';

export type EvidenceStatus =
  | 'Evidence Found'
  | 'Partial Evidence'
  | 'Not Found'
  | 'Needs Human Review';

export type SkillCategory =
  | 'Technical'
  | 'Tools & Frameworks'
  | 'Soft Skills'
  | 'Domain';

export interface CandidateExperience {
  id: string;
  company: string;
  designation: string;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
  location?: string;
  responsibilities: string[];
  achievements?: string[];
  projects?: string[];
  extractionState?: InformationState;
}

export interface CandidateEducation {
  id: string;
  institution: string;
  qualification: string;
  specialization: string;
  graduationYear: string;
  extractionState?: InformationState;
}

export interface CandidateSkill {
  id: string;
  name: string;
  category: SkillCategory;
  source: 'CV Extracted' | 'Recruiter Added';
  verificationStatus: 'Extracted' | 'Verified' | 'Needs Review';
}

export interface CandidateEvidence {
  id: string;
  candidateId: string;
  criterionId: string;
  criterionName: string;
  criterionWeight: number;
  isMandatory: boolean;
  evidenceText: string;
  sourceSection: string;
  evidenceStatus: EvidenceStatus;
  relevantCandidateInfo?: string;
  recruiterNotes?: string;
  lastUpdated?: string;
}

export interface CVDocument {
  id: string;
  candidateId: string;
  filename: string;
  fileType: 'pdf' | 'docx' | 'doc' | 'other';
  fileSize: number;
  uploadedAt: string;
  processingStatus: CVProcessingStatus;
  extractedText: string;
  parsingErrors?: string[];
}

export interface CandidateActivity {
  id: string;
  candidateId: string;
  action: string;
  description: string;
  actorName: string;
  createdAt: string;
}

export interface ExtractedProfile {
  summary?: string;
  experiences: CandidateExperience[];
  education: CandidateEducation[];
  skills: CandidateSkill[];
  certifications: string[];
  rawTextPreview?: string;
  extractionConfidence?: 'High' | 'Medium' | 'Low';
  extractionStates?: {
    summary?: InformationState;
    experience?: InformationState;
    education?: InformationState;
    skills?: InformationState;
  };
}

export interface Candidate {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  designation: string;
  currentCompany: string;
  totalExperience: number;
  location: string;
  linkedInUrl?: string;
  portfolioUrl?: string;
  additionalNotes?: string;
  positionId: string;
  positionTitle?: string;
  positionDepartment?: string;
  applicationStatus: ApplicationStatus;
  cvDocumentId?: string;
  cvProcessingStatus: CVProcessingStatus;
  extractedProfile: ExtractedProfile;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
  // Backward compatibility alias getters/fields
  name?: string;
  role?: string;
  department?: string;
  stage?: CandidateStage;
  matchScore?: number;
  appliedDate?: string;
  experienceYears?: number;
  skills?: string[];
  interviewerRating?: number;
  avatar?: string;
}

// Backward compatibility types
export type CandidateStage =
  | 'Applied'
  | 'AI Reviewed'
  | 'Shortlisted'
  | 'Interviewing'
  | 'Decision Pending'
  | 'Hired'
  | 'Rejected'
  | 'Selected'
  | 'Withdrawn'
  | 'CV Review'
  | 'New';

export interface PipelineStageInfo {
  id: string;
  name: CandidateStage;
  count: number;
  percentage: number;
  trend: string;
  accentColor: string;
  description: string;
}

export interface SummaryMetric {
  id: string;
  label: string;
  value: string;
  numericValue: number;
  change: string;
  trend: 'up' | 'down' | 'neutral';
  timeframe: string;
  iconName: string;
  secondaryInfo?: string;
}

export type ActivityType =
  | 'feedback'
  | 'ai_eval'
  | 'interview_scheduled'
  | 'stage_changed'
  | 'rubric_created'
  | 'candidate_added'
  | 'cv_uploaded';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  actor: {
    name: string;
    role: string;
    avatar?: string;
    isAi?: boolean;
  };
  title: string;
  description: string;
  timestamp: string;
  timeAgo: string;
  candidateName?: string;
  positionTitle?: string;
  score?: number;
  badge?: {
    text: string;
    variant: 'success' | 'warning' | 'info' | 'purple' | 'neutral' | 'danger';
  };
}

export interface InterviewSchedule {
  id: string;
  candidateName: string;
  candidateRole: string;
  candidateAvatar?: string;
  positionTitle: string;
  stageName: string;
  dateTime: string;
  timeFormatted: string;
  dateFormatted: string;
  duration: string;
  format: 'Video Call' | 'In-person' | 'Technical Lab';
  interviewers: {
    name: string;
    role: string;
    avatar?: string;
  }[];
  status: 'Confirmed' | 'In Progress' | 'Completed' | 'Pending Feedback';
  scorecardStatus?: 'Submitted' | 'Draft' | 'Pending';
}

export interface Workspace {
  id: string;
  name: string;
  tier: string;
  logo: string;
  activePositionsCount: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  company: string;
  avatar: string;
}

export * from './candidatePortalTypes';
export * from './interviewTypes';
export * from './copilotTypes';
export * from './analyticsTypes';
export * from './decisionIntelligenceTypes';
