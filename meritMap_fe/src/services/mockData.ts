import {
  Position,
  Candidate,
  PipelineStageInfo,
  SummaryMetric,
  ActivityItem,
  InterviewSchedule,
  Workspace,
  UserProfile
} from '../types';

export const currentUser: UserProfile = {
  id: 'usr_alex_01',
  name: 'Alex Morgan',
  email: 'alex.morgan@acmetech.io',
  role: 'Talent Acquisition Lead',
  company: 'Acme Technologies',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256'
};

export const currentWorkspace: Workspace = {
  id: 'ws_acme_main',
  name: 'Acme Technologies',
  tier: 'Enterprise AI Suite',
  logo: 'AT',
  activePositionsCount: 8
};

export const workspacesList: Workspace[] = [
  {
    id: 'ws_acme_main',
    name: 'Acme Technologies',
    tier: 'Enterprise AI Suite',
    logo: 'AT',
    activePositionsCount: 8
  },
  {
    id: 'ws_acme_labs',
    name: 'Acme AI Labs',
    tier: 'Growth Tier',
    logo: 'AL',
    activePositionsCount: 3
  },
  {
    id: 'ws_acme_ventures',
    name: 'Acme Ventures & Incubation',
    tier: 'Scale Tier',
    logo: 'AV',
    activePositionsCount: 2
  }
];

export const summaryMetrics: SummaryMetric[] = [
  {
    id: 'active_positions',
    label: 'Active Positions',
    value: '08',
    numericValue: 8,
    change: '+2 this month',
    trend: 'up',
    timeframe: 'vs last month',
    iconName: 'Briefcase',
    secondaryInfo: 'Across 4 engineering squads'
  },
  {
    id: 'total_candidates',
    label: 'Total Candidates',
    value: '124',
    numericValue: 124,
    change: '+18 this week',
    trend: 'up',
    timeframe: 'in active pipeline',
    iconName: 'Users',
    secondaryInfo: '68% match criteria baseline'
  },
  {
    id: 'interviews_scheduled',
    label: 'Interviews Scheduled',
    value: '16',
    numericValue: 16,
    change: '4 scheduled today',
    trend: 'neutral',
    timeframe: 'next 5 business days',
    iconName: 'CalendarCheck',
    secondaryInfo: '100% interviewer confirmed'
  },
  {
    id: 'awaiting_feedback',
    label: 'Awaiting Feedback',
    value: '07',
    numericValue: 7,
    change: 'Requires action',
    trend: 'down',
    timeframe: 'scorecards pending',
    iconName: 'Clock',
    secondaryInfo: 'Avg delay: 18 hours'
  }
];

export const pipelineStages: PipelineStageInfo[] = [
  {
    id: 'applied',
    name: 'Applied',
    count: 124,
    percentage: 100,
    trend: '+14% inflow',
    accentColor: '#6366F1',
    description: 'Incoming applicants & direct outbound sourced'
  },
  {
    id: 'ai_reviewed',
    name: 'AI Reviewed',
    count: 86,
    percentage: 69.3,
    trend: '69% qualification',
    accentColor: '#818CF8',
    description: 'Evaluated against structured role rubrics'
  },
  {
    id: 'shortlisted',
    name: 'Shortlisted',
    count: 42,
    percentage: 33.8,
    trend: '48% progression',
    accentColor: '#A78BFA',
    description: 'Screened & validated for interviewer rounds'
  },
  {
    id: 'interviewing',
    name: 'Interviewing',
    count: 24,
    percentage: 19.3,
    trend: '24 in active loops',
    accentColor: '#38BDF8',
    description: 'Technical, systems and behavioral loops'
  },
  {
    id: 'decision_pending',
    name: 'Decision Pending',
    count: 12,
    percentage: 9.6,
    trend: 'Final debrief pending',
    accentColor: '#10B981',
    description: 'Final scorecards & offer committee review'
  }
];

import { initialSeedPositions } from './positionsService';

export const recentPositions: Position[] = initialSeedPositions;

export const recentActivities: ActivityItem[] = [
  {
    id: 'act_01',
    type: 'feedback',
    actor: {
      name: 'Sarah Lin',
      role: 'Staff Frontend Engineer',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=256'
    },
    title: 'Scorecard submitted: Strong Hire (4.8 / 5.0)',
    description: 'Submitted Architecture & Performance deep-dive evaluation for David Kim.',
    timestamp: '2025-05-14T09:42:00Z',
    timeAgo: '14m ago',
    candidateName: 'David Kim',
    positionTitle: 'Senior Frontend Platform Architect',
    score: 4.8,
    badge: {
      text: 'Strong Hire',
      variant: 'success'
    }
  },
  {
    id: 'act_02',
    type: 'ai_eval',
    actor: {
      name: 'MeritMap Copilot',
      role: 'AI Evaluation Engine',
      isAi: true
    },
    title: 'AI Batch Rubric Screening completed',
    description: 'Parsed 12 new applicants against structured rubric. 7 shortlisted with >85% alignment.',
    timestamp: '2025-05-14T08:30:00Z',
    timeAgo: '1h ago',
    positionTitle: 'Staff Distributed Systems Engineer',
    badge: {
      text: 'AI Synthesis',
      variant: 'purple'
    }
  },
  {
    id: 'act_03',
    type: 'interview_scheduled',
    actor: {
      name: 'Alex Morgan',
      role: 'Talent Acquisition Lead',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256'
    },
    title: 'Technical Round 2 scheduled',
    description: 'Systems Design interview scheduled with Michael Chen and Dr. Marcus Vance for 2:30 PM.',
    timestamp: '2025-05-14T07:15:00Z',
    timeAgo: '3h ago',
    candidateName: 'Michael Chen',
    positionTitle: 'Lead AI / ML Research Scientist',
    badge: {
      text: 'Calendar Synced',
      variant: 'info'
    }
  },
  {
    id: 'act_04',
    type: 'stage_changed',
    actor: {
      name: 'Elena Rostova',
      role: 'VP of Engineering',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=256'
    },
    title: 'Moved to Decision Pending',
    description: 'Completed 4-round loop with unanimous positive recommendations. Compensation package review.',
    timestamp: '2025-05-13T16:00:00Z',
    timeAgo: 'Yesterday',
    candidateName: 'Amara Okafor',
    positionTitle: 'Principal Product Designer',
    badge: {
      text: 'Stage: Decision Pending',
      variant: 'warning'
    }
  },
  {
    id: 'act_05',
    type: 'rubric_created',
    actor: {
      name: 'MeritMap Copilot',
      role: 'AI Evaluation Engine',
      isAi: true
    },
    title: 'Competency Rubric generated',
    description: 'Generated 5 structured evaluation dimensions with behavioral evidence markers.',
    timestamp: '2025-05-13T14:10:00Z',
    timeAgo: 'Yesterday',
    positionTitle: 'Director of Product Management (Enterprise)',
    badge: {
      text: 'Rubric Active',
      variant: 'neutral'
    }
  }
];

import { initialSeedCandidates } from './candidatesService';

export const candidatesMockList: Candidate[] = initialSeedCandidates;

export const upcomingInterviewsList: InterviewSchedule[] = [
  {
    id: 'int_01',
    candidateName: 'David Kim',
    candidateRole: 'Senior Frontend Platform Architect',
    candidateAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=256',
    positionTitle: 'Senior Frontend Platform Architect',
    stageName: 'Technical Architecture & Performance',
    dateTime: '2025-05-14T14:30:00Z',
    timeFormatted: '2:30 PM - 3:30 PM EDT',
    dateFormatted: 'Today, May 14',
    duration: '60 min',
    format: 'Video Call',
    interviewers: [
      { name: 'Sarah Lin', role: 'Staff Frontend Lead' },
      { name: 'Jason Zhao', role: 'Principal Engineer' }
    ],
    status: 'Confirmed',
    scorecardStatus: 'Pending'
  },
  {
    id: 'int_02',
    candidateName: 'Michael Chen',
    candidateRole: 'Lead AI / ML Research Scientist',
    candidateAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256',
    positionTitle: 'Lead AI / ML Research Scientist',
    stageName: 'AI Reasoning & LLM Evaluation Lab',
    dateTime: '2025-05-14T16:00:00Z',
    timeFormatted: '4:00 PM - 5:15 PM EDT',
    dateFormatted: 'Today, May 14',
    duration: '75 min',
    format: 'Technical Lab',
    interviewers: [
      { name: 'Dr. Marcus Vance', role: 'Head of AI Research' }
    ],
    status: 'Confirmed',
    scorecardStatus: 'Draft'
  },
  {
    id: 'int_03',
    candidateName: 'Sophia Patel',
    candidateRole: 'Staff Distributed Systems Engineer',
    candidateAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=256',
    positionTitle: 'Staff Distributed Systems Engineer',
    stageName: 'System Architecture & Concurrency',
    dateTime: '2025-05-15T11:00:00Z',
    timeFormatted: '11:00 AM - 12:00 PM EDT',
    dateFormatted: 'Tomorrow, May 15',
    duration: '60 min',
    format: 'Video Call',
    interviewers: [
      { name: 'Elena Rostova', role: 'VP of Engineering' },
      { name: 'Tariq Al-Mansoor', role: 'Senior Staff SRE' }
    ],
    status: 'Confirmed',
    scorecardStatus: 'Pending'
  }
];

export const aiCopilotQuickPrompts = [
  'Summarize Senior Backend pipeline health & bottlenecks',
  'Compare shortlisted ML candidates by technical evidence',
  'Generate structured interview rubric for Staff Frontend',
  'Show scorecards awaiting feedback older than 24 hours',
  'Draft candidate calibration debrief for Amara Okafor'
];
