/**
 * ============================================================================
 * PHASE 6: INTERVIEW MANAGEMENT & STRUCTURED INTERVIEW SCORECARDS
 * Type Definitions & Domain Models
 * ============================================================================
 */

export type InterviewRound =
  | 'Screening'
  | 'Technical Interview'
  | 'System Design'
  | 'Managerial Interview'
  | 'Cultural and Collaboration Discussion'
  | 'Final Interview'
  | 'Custom Round';

export type InterviewMode = 'Online' | 'In-person';

export type InterviewStatus =
  | 'Draft'
  | 'Scheduled'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export type ScorecardRatingValue = 1 | 2 | 3 | 4 | 5;
export type ScorecardRating = ScorecardRatingValue | 'Not Assessed';

export type OverallRecommendation =
  | 'Strong No Hire'
  | 'No Hire'
  | 'Neutral / Leaning'
  | 'Hire'
  | 'Strong Hire';

export type QuestionCategory =
  | 'Technical knowledge'
  | 'Problem solving'
  | 'System design'
  | 'Practical experience'
  | 'Communication'
  | 'Leadership'
  | 'Collaboration'
  | 'Situational judgement';

export interface AssignedInterviewer {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  responsibility?: string;
  assignedCriteriaIds?: string[];
}

export interface InterviewQuestion {
  id: string;
  interviewId?: string;
  questionText: string;
  criterionId?: string;
  criterionName?: string;
  category: QuestionCategory;
  intendedCompetency: string;
  assignedInterviewerId?: string;
  assignedInterviewerName?: string;
  expectedEvidenceGuidance: string;
  followUpPrompts?: string[];
  displayOrder: number;
  isGenerated?: boolean;
}

export interface CriterionScore {
  criterionId: string;
  criterionName: string;
  rating: ScorecardRating;
  evidenceNotes: string;
  confidence?: 'High' | 'Medium' | 'Low';
}

export interface QuestionFeedback {
  questionId: string;
  questionText: string;
  notes: string;
  rating?: ScorecardRating;
}

export interface ScorecardRevision {
  revisionNumber: number;
  submittedAt: string;
  criterionScores: Record<string, CriterionScore>;
  questionFeedback: Record<string, QuestionFeedback>;
  overallRecommendation: OverallRecommendation | null;
  overallObservations: string;
  reopenedAt?: string;
  reopenedBy?: string;
  reopenReason?: string;
}

export interface InterviewerScorecard {
  id: string;
  interviewId: string;
  interviewerId: string;
  interviewerName: string;
  interviewerEmail: string;
  interviewerRole: string;
  candidateId: string;
  criterionScores: Record<string, CriterionScore>;
  questionFeedback: Record<string, QuestionFeedback>;
  overallRecommendation: OverallRecommendation | null;
  overallObservations: string;
  status: 'Draft' | 'Submitted';
  submittedAt?: string;
  lastUpdatedAt: string;
  revisionNumber?: number;
  revisions?: ScorecardRevision[];
  isReopened?: boolean;
  reopenedAt?: string;
  reopenedBy?: string;
  reopenReason?: string;
}

export interface RecruiterCalibrationDecision {
  id: string;
  interviewId: string;
  candidateId: string;
  recruiterName: string;
  calibratedAt: string;
  finalAssessment:
    | 'Strong Hire'
    | 'Hire'
    | 'Neutral'
    | 'No Hire'
    | 'Strong No Hire'
    | 'Needs Follow-up Round';
  calibrationNotes: string;
  agreementsSummary: string;
  disagreementsSummary: string;
  actionItems?: string[];
}

export interface Interview {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail?: string;
  candidateAvatar?: string;
  positionId: string;
  positionTitle: string;
  positionDepartment?: string;
  title: string;
  round: InterviewRound;
  customRoundName?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationMinutes: number; // e.g. 45, 60
  timeZone: string; // e.g. 'PST (UTC-8)'
  mode: InterviewMode;
  meetingLocationOrUrl: string;
  assignedInterviewers: AssignedInterviewer[];
  questions: InterviewQuestion[];
  status: InterviewStatus;
  notes?: string;
  scorecardsCount: number;
  scorecardsCompletedCount: number;
  calibrationDecision?: RecruiterCalibrationDecision;
  createdAt: string;
  updatedAt: string;
}

export interface RatingDescriptor {
  value: ScorecardRating;
  label: string;
  description: string;
  color: string;
}

export const SCORECARD_RATING_SCALE: RatingDescriptor[] = [
  {
    value: 1,
    label: 'Significantly Below Expectations',
    description: 'Demonstrated severe gaps in knowledge, problem-solving, or experience required for the level.',
    color: '#ef4444'
  },
  {
    value: 2,
    label: 'Below Expectations',
    description: 'Demonstrated partial capability but required heavy guidance or showed unaddressed gaps.',
    color: '#f97316'
  },
  {
    value: 3,
    label: 'Meets Expectations',
    description: 'Solid performance aligned with the level expected for this position with concrete examples.',
    color: '#3b82f6'
  },
  {
    value: 4,
    label: 'Exceeds Expectations',
    description: 'Strong, thorough answers demonstrating deep mastery, proactive thinking, and high craftsmanship.',
    color: '#6366f1'
  },
  {
    value: 5,
    label: 'Exceptional',
    description: 'World-class depth, exemplary architectural clarity, strategic insight, or leadership presence.',
    color: '#10b981'
  },
  {
    value: 'Not Assessed',
    label: 'Not Assessed',
    description: 'Not evaluated in this round or insufficient evidence collected (not treated as negative score).',
    color: '#94a3b8'
  }
];

export const DEMO_INTERVIEWERS: AssignedInterviewer[] = [
  {
    id: 'usr_sarah_lin',
    name: 'Sarah Lin',
    email: 'sarah.lin@meritmap.io',
    role: 'VP of Engineering / Hiring Manager',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80',
    responsibility: 'Technical leadership, architectural alignment, and team fit'
  },
  {
    id: 'usr_marcus_brody',
    name: 'Marcus Brody',
    email: 'm.brody@meritmap.io',
    role: 'Principal Systems Architect',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    responsibility: 'System design, scale, distributed state, and fault tolerance'
  },
  {
    id: 'usr_jordan_hayes',
    name: 'Jordan Hayes',
    email: 'j.hayes@meritmap.io',
    role: 'Engineering Manager, Frontend',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    responsibility: 'Practical coding, component primitives, Web Vitals, and collaboration'
  },
  {
    id: 'usr_aris_thorne',
    name: 'Dr. Aris Thorne',
    email: 'aris.thorne@meritmap.io',
    role: 'Staff AI Research Scientist',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    responsibility: 'Machine learning reasoning, model alignment, and algorithmic rigor'
  },
  {
    id: 'usr_elena_rostova',
    name: 'Elena Rostova',
    email: 'elena.rostova@meritmap.io',
    role: 'Director of Product Design',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80',
    responsibility: 'Design systems, product UX philosophy, and cross-functional empathy'
  },
  {
    id: 'usr_alex_rivera',
    name: 'Alex Rivera',
    email: 'alex.rivera@meritmap.io',
    role: 'Lead Technical Recruiter',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&auto=format&fit=crop&q=80',
    responsibility: 'Candidate screening, salary expectations, role calibration, and onboarding'
  }
];
