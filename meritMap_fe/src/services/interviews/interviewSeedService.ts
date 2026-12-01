import {
  Interview,
  InterviewerScorecard,
  RecruiterCalibrationDecision,
  InterviewQuestion,
  AssignedInterviewer,
  DEMO_INTERVIEWERS
} from '../../types';

export const SEED_INTERVIEWS: Interview[] = [
  // 1. David Kim - Round 2 System Design & Architecture (COMPLETED & CALIBRATED)
  {
    id: 'int_david_kim_01',
    candidateId: 'cand_david_kim',
    candidateName: 'David Kim',
    candidateEmail: 'david.kim@example.com',
    candidateAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    positionId: 'pos_04',
    positionTitle: 'Senior Frontend Platform Architect',
    positionDepartment: 'Web Foundations',
    title: 'Round 2: Frontend Architecture & Distributed State Design',
    round: 'System Design',
    date: '2025-05-06',
    startTime: '10:00',
    durationMinutes: 60,
    timeZone: 'PST (UTC-8)',
    mode: 'Online',
    meetingLocationOrUrl: 'https://meet.google.com/mmp-arch-dkim',
    assignedInterviewers: [
      {
        ...DEMO_INTERVIEWERS[0], // Sarah Lin
        responsibility: 'Lead rubric scoring on architectural modularity and team fit'
      },
      {
        ...DEMO_INTERVIEWERS[1], // Marcus Brody
        responsibility: 'Deep-dive on state scalability, Web Vitals, and cache invalidation'
      }
    ],
    questions: [
      {
        id: 'q_int_01',
        interviewId: 'int_david_kim_01',
        questionText: 'How would you architect a zero-downtime migration of a mission-critical web application from a legacy monolith to a micro-frontend architecture?',
        criterionId: 'pos4_crit1',
        criterionName: 'Frontend Architecture & State Optimization',
        category: 'System design',
        intendedCompetency: 'Architectural modularity, isolation, and gradual migration strategies',
        assignedInterviewerId: 'usr_sarah_lin',
        assignedInterviewerName: 'Sarah Lin',
        expectedEvidenceGuidance: 'Look for clear risk mitigations, versioning protocols, shared contract definitions, and asset caching strategies.',
        followUpPrompts: [
          'How do you handle shared dependencies (e.g. React version mismatches) across independent micro-apps?',
          'What telemetry would you put in place to detect degradation early?'
        ],
        displayOrder: 1,
        isGenerated: true
      },
      {
        id: 'q_int_02',
        interviewId: 'int_david_kim_01',
        questionText: 'Can you walk through a scenario where you diagnosed and resolved an elusive Core Web Vitals INP (Interaction to Next Paint) latency spike in a high-traffic app?',
        criterionId: 'pos4_crit1',
        criterionName: 'Frontend Architecture & State Optimization',
        category: 'Practical experience',
        intendedCompetency: 'Runtime performance profiling, Chrome DevTools performance trace analysis, and main thread unblocking',
        assignedInterviewerId: 'usr_marcus_brody',
        assignedInterviewerName: 'Marcus Brody',
        expectedEvidenceGuidance: 'Candidate should describe flamegraph inspection, long tasks identification, yield-to-main strategy (scheduler/postTask), and measured before/after metrics.',
        followUpPrompts: [
          'How did you prevent regressing this metric in subsequent developer pull requests?'
        ],
        displayOrder: 2,
        isGenerated: true
      },
      {
        id: 'q_int_03',
        interviewId: 'int_david_kim_01',
        questionText: 'How do you structure component design tokens and primitives to support 15+ engineering teams while maintaining strict WAI-ARIA accessibility compliance?',
        criterionId: 'pos4_crit2',
        criterionName: 'Enterprise Design System Leadership',
        category: 'Leadership',
        intendedCompetency: 'Design systems governance, headless primitives composition, and accessibility standards',
        assignedInterviewerId: 'usr_sarah_lin',
        assignedInterviewerName: 'Sarah Lin',
        expectedEvidenceGuidance: 'Look for compound component patterns, automated axe-core pipelines, keyboard trap mitigations, and cross-team RFC processes.',
        displayOrder: 3,
        isGenerated: true
      }
    ],
    status: 'Completed',
    notes: 'In-depth architectural review. Candidate shared live diagramming and deep production examples.',
    scorecardsCount: 2,
    scorecardsCompletedCount: 2,
    calibrationDecision: {
      id: 'cal_dkim_01',
      interviewId: 'int_david_kim_01',
      candidateId: 'cand_david_kim',
      recruiterName: 'Alex Rivera (Lead Technical Recruiter)',
      calibratedAt: '2025-05-06T18:30:00Z',
      finalAssessment: 'Strong Hire',
      calibrationNotes: 'Both Sarah Lin and Marcus Brody were deeply impressed by David\'s practical mastery of modern React 19 concurrent patterns and micro-frontend isolation. Marcus noted exceptional clarity in web vitals profiling. Consensus is to advance to Final Executive Round.',
      agreementsSummary: 'Strong agreement across both interviewers (Rating 5/5 from Sarah, 5/5 from Marcus on Frontend Architecture). Both praised his RFC communication and pragmatic governance.',
      disagreementsSummary: 'Minor nuance: Sarah rated Design Systems at 5/5 while Marcus rated at 4/5 noting David could elaborate more on mobile responsiveness tokens.',
      actionItems: ['Schedule Final Culture & Executive debrief with VP Product', 'Verify reference details for WebFoundry tenure']
    },
    createdAt: '2025-05-04T10:00:00Z',
    updatedAt: '2025-05-06T18:30:00Z'
  },

  // 2. David Kim - Final Executive & Collaboration Round (SCHEDULED / UPCOMING)
  {
    id: 'int_david_kim_02',
    candidateId: 'cand_david_kim',
    candidateName: 'David Kim',
    candidateEmail: 'david.kim@example.com',
    candidateAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    positionId: 'pos_04',
    positionTitle: 'Senior Frontend Platform Architect',
    positionDepartment: 'Web Foundations',
    title: 'Final Round: Executive Vision, Collaboration & Mentorship',
    round: 'Final Interview',
    date: '2025-05-14',
    startTime: '14:30',
    durationMinutes: 45,
    timeZone: 'PST (UTC-8)',
    mode: 'Online',
    meetingLocationOrUrl: 'https://meet.google.com/mmp-exec-dkim',
    assignedInterviewers: [
      {
        ...DEMO_INTERVIEWERS[4], // Elena Rostova
        responsibility: 'Cross-functional design alignment and product engineering empathy'
      },
      {
        ...DEMO_INTERVIEWERS[5], // Alex Rivera
        responsibility: 'Career growth alignment, team leadership, and expectations'
      }
    ],
    questions: [
      {
        id: 'q_int_04',
        interviewId: 'int_david_kim_02',
        questionText: 'How do you foster a high-trust culture between product designers and frontend engineers when engineering deadlines conflict with design perfection?',
        criterionId: 'pos4_crit2',
        criterionName: 'Enterprise Design System Leadership',
        category: 'Collaboration',
        intendedCompetency: 'Cross-functional diplomacy, compromise frameworks, and empathy',
        assignedInterviewerId: 'usr_elena_rostova',
        assignedInterviewerName: 'Elena Rostova',
        expectedEvidenceGuidance: 'Candidate should describe design-eng paired spikes, phased delivery milestones, and shared acceptance criteria.',
        displayOrder: 1,
        isGenerated: true
      },
      {
        id: 'q_int_05',
        interviewId: 'int_david_kim_02',
        questionText: 'Can you share an example of mentoring a junior or mid-level engineer who struggled with complex TypeScript generics or architectural RFCs?',
        criterionId: 'pos4_crit3',
        criterionName: 'Technical Mentorship & Code Health Governance',
        category: 'Leadership',
        intendedCompetency: 'Mentorship patience, structured feedback, and psychological safety',
        assignedInterviewerId: 'usr_alex_rivera',
        assignedInterviewerName: 'Alex Rivera',
        expectedEvidenceGuidance: 'Look for structured 1:1 pairing, positive reinforcement, and measurable engineer promotion or growth.',
        displayOrder: 2,
        isGenerated: true
      }
    ],
    status: 'Scheduled',
    notes: 'Final step before formal offer presentation. Candidate notified.',
    scorecardsCount: 2,
    scorecardsCompletedCount: 0,
    createdAt: '2025-05-07T11:00:00Z',
    updatedAt: '2025-05-07T11:00:00Z'
  },

  // 3. Amara Okafor - Round 1 Portfolio & Systems Debrief (COMPLETED - DIVERGENCE SCENARIO)
  {
    id: 'int_amara_okafor_01',
    candidateId: 'cand_amara_okafor',
    candidateName: 'Amara Okafor',
    candidateEmail: 'amara.okafor@example.com',
    candidateAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80',
    positionId: 'pos_02',
    positionTitle: 'Principal Product Designer',
    positionDepartment: 'Product Experience',
    title: 'Round 1: Enterprise Design Systems & Design-to-Code Parity',
    round: 'Technical Interview',
    date: '2025-05-05',
    startTime: '13:00',
    durationMinutes: 60,
    timeZone: 'EST (UTC-5)',
    mode: 'Online',
    meetingLocationOrUrl: 'https://meet.google.com/mmp-design-aokafor',
    assignedInterviewers: [
      {
        ...DEMO_INTERVIEWERS[4], // Elena Rostova
        responsibility: 'Evaluate token taxonomy, component modularity, and visual hierarchy'
      },
      {
        ...DEMO_INTERVIEWERS[2], // Jordan Hayes
        responsibility: 'Assess developer handoff, token JSON pipelines, and engineering empathy'
      }
    ],
    questions: [
      {
        id: 'q_int_06',
        interviewId: 'int_amara_okafor_01',
        questionText: 'Can you walk through your process for defining semantic token layers that scale across web, iOS, and Android dark mode?',
        criterionId: 'pos2_crit1',
        criterionName: 'Multi-Platform Design Systems',
        category: 'System design',
        intendedCompetency: 'Token taxonomy, alias mappings, and cross-platform token transformations',
        assignedInterviewerId: 'usr_elena_rostova',
        assignedInterviewerName: 'Elena Rostova',
        expectedEvidenceGuidance: 'Candidate should describe Global -> Alias -> Component tokens hierarchy with Style Dictionary or Tokens Studio workflows.',
        displayOrder: 1,
        isGenerated: true
      },
      {
        id: 'q_int_07',
        interviewId: 'int_amara_okafor_01',
        questionText: 'How do you handle edge cases where developer components deviate from Figma specifications due to legacy framework constraints?',
        criterionId: 'pos2_crit2',
        criterionName: 'Design-Engineering Collaboration',
        category: 'Collaboration',
        intendedCompetency: 'Pragmatic technical compromise, visual regression reviews, and pairing',
        assignedInterviewerId: 'usr_jordan_hayes',
        assignedInterviewerName: 'Jordan Hayes',
        expectedEvidenceGuidance: 'Look for proactive code-side Figma inspections, shared Storybook testing, and mutual respect.',
        displayOrder: 2,
        isGenerated: true
      }
    ],
    status: 'Completed',
    notes: 'Detailed portfolio walkthrough. Strong token depth; discussion around developer handoff.',
    scorecardsCount: 2,
    scorecardsCompletedCount: 2,
    calibrationDecision: {
      id: 'cal_aokafor_01',
      interviewId: 'int_amara_okafor_01',
      candidateId: 'cand_amara_okafor',
      recruiterName: 'Alex Rivera (Lead Technical Recruiter)',
      calibratedAt: '2025-05-05T17:45:00Z',
      finalAssessment: 'Hire',
      calibrationNotes: 'Elena gave Exceptional marks (5/5) for multi-platform token taxonomy and visual craftsmanship. Jordan gave Meets Expectations (3/5) noting Amara focused heavily on Figma and less on live CSS/DOM inspect tools. After calibration discussion, team agreed her design governance is top-tier and engineering handoff is solid. Advance to Managerial round.',
      agreementsSummary: 'Both agreed Amara has extraordinary visual polish and design system leadership experience.',
      disagreementsSummary: 'Rating divergence on Design-Engineering collaboration (Elena: 5/5 vs Jordan: 3/5). Jordan wanted deeper exposure to Git / PR review workflows.',
      actionItems: ['Include a short live-pairing question with engineering manager in Round 2']
    },
    createdAt: '2025-05-03T15:00:00Z',
    updatedAt: '2025-05-05T17:45:00Z'
  },

  // 4. Elena Rostova - Technical Lab & Deep Reasoning (IN PROGRESS)
  {
    id: 'int_elena_rostova_01',
    candidateId: 'cand_elena_rostova',
    candidateName: 'Elena Rostova',
    candidateEmail: 'elena.rostova@example.com',
    candidateAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80',
    positionId: 'pos_03',
    positionTitle: 'Lead AI / ML Research Scientist',
    positionDepartment: 'Applied AI & Reasoning',
    title: 'Round 3: Distributed Reasoning & Model Evaluation Lab',
    round: 'Technical Interview',
    date: '2025-05-10',
    startTime: '11:00',
    durationMinutes: 90,
    timeZone: 'PST (UTC-8)',
    mode: 'Online',
    meetingLocationOrUrl: 'https://meet.google.com/mmp-ai-erostova',
    assignedInterviewers: [
      {
        ...DEMO_INTERVIEWERS[3], // Dr. Aris Thorne
        responsibility: 'Deep-dive on LLM hallucination benchmarking and reinforcement alignment'
      },
      {
        ...DEMO_INTERVIEWERS[0], // Sarah Lin
        responsibility: 'Compute budget optimization, GPU clustering, and serving latency'
      }
    ],
    questions: [
      {
        id: 'q_int_08',
        interviewId: 'int_elena_rostova_01',
        questionText: 'How do you design a synthetic evaluation benchmark that reliably catches hallucinated numerical reasoning without false positives?',
        criterionId: 'pos3_crit1',
        criterionName: 'Model Reasoning & Alignment Rigor',
        category: 'Technical knowledge',
        intendedCompetency: 'Benchmark synthesis, ground-truth verification, and automated LLM-as-judge calibrators',
        assignedInterviewerId: 'usr_aris_thorne',
        assignedInterviewerName: 'Dr. Aris Thorne',
        expectedEvidenceGuidance: 'Candidate should describe chain-of-thought verification, deterministic unit validation, and inter-rater reliability.',
        displayOrder: 1,
        isGenerated: true
      }
    ],
    status: 'In Progress',
    notes: 'Aris Thorne has submitted scorecard. Sarah Lin scorecard is in draft.',
    scorecardsCount: 2,
    scorecardsCompletedCount: 1,
    createdAt: '2025-05-08T09:00:00Z',
    updatedAt: '2025-05-10T12:00:00Z'
  },

  // 5. Marcus Vance - Screening & Culture (SCHEDULED)
  {
    id: 'int_marcus_vance_01',
    candidateId: 'cand_marcus_vance',
    candidateName: 'Marcus Vance',
    candidateEmail: 'marcus.v@example.com',
    candidateAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    positionId: 'pos_01',
    positionTitle: 'Staff Backend Distributed Systems Engineer',
    positionDepartment: 'Core Infrastructure',
    title: 'Round 1: Initial Technical Screening & Distributed Systems Background',
    round: 'Screening',
    date: '2025-05-12',
    startTime: '15:00',
    durationMinutes: 45,
    timeZone: 'EST (UTC-5)',
    mode: 'Online',
    meetingLocationOrUrl: 'https://meet.google.com/mmp-screen-mvance',
    assignedInterviewers: [
      {
        ...DEMO_INTERVIEWERS[5], // Alex Rivera
        responsibility: 'Initial technical background, scale metrics, and compensation expectations'
      }
    ],
    questions: [
      {
        id: 'q_int_09',
        interviewId: 'int_marcus_vance_01',
        questionText: 'Can you describe the highest QPS distributed data pipeline you maintained, and how you approached consensus and partition tolerance?',
        criterionId: 'pos1_crit1',
        criterionName: 'Distributed Consensus & Scale',
        category: 'Problem solving',
        intendedCompetency: 'Raft/Paxos knowledge, backpressure mechanics, and write-ahead logs',
        assignedInterviewerId: 'usr_alex_rivera',
        assignedInterviewerName: 'Alex Rivera',
        expectedEvidenceGuidance: 'Look for concrete throughput figures (e.g. 50k+ req/sec), zero-loss guarantees, and cluster failure recovery.',
        displayOrder: 1,
        isGenerated: true
      }
    ],
    status: 'Scheduled',
    notes: 'Candidate has strong 8-year Go/Rust background at FinTech.',
    scorecardsCount: 1,
    scorecardsCompletedCount: 0,
    createdAt: '2025-05-08T16:00:00Z',
    updatedAt: '2025-05-08T16:00:00Z'
  }
];

export const SEED_SCORECARDS: InterviewerScorecard[] = [
  // Scorecard 1: Sarah Lin for David Kim (Round 2) - SUBMITTED
  {
    id: 'sc_sarah_dkim_01',
    interviewId: 'int_david_kim_01',
    interviewerId: 'usr_sarah_lin',
    interviewerName: 'Sarah Lin',
    interviewerEmail: 'sarah.lin@meritmap.io',
    interviewerRole: 'VP of Engineering / Hiring Manager',
    candidateId: 'cand_david_kim',
    criterionScores: {
      pos4_crit1: {
        criterionId: 'pos4_crit1',
        criterionName: 'Frontend Architecture & State Optimization',
        rating: 5,
        evidenceNotes: 'David articulated a masterclass in zero-downtime micro-frontend decoupling. He detailed exact module federation boundaries, runtime version arbitration, and asset preload graphs.',
        confidence: 'High'
      },
      pos4_crit2: {
        criterionId: 'pos4_crit2',
        criterionName: 'Enterprise Design System Leadership',
        rating: 5,
        evidenceNotes: 'Exceptional depth on headless primitives and compound component ergonomics. He demonstrated how automated visual regression pipelines reduced review overhead across 14 teams.',
        confidence: 'High'
      },
      pos4_crit3: {
        criterionId: 'pos4_crit3',
        criterionName: 'Technical Mentorship & Code Health Governance',
        rating: 4,
        evidenceNotes: 'Clear passion for pairing and RFC documentation. Shared a strong anecdote on guiding a mid-level engineer through complex TypeScript generics.',
        confidence: 'High'
      }
    },
    questionFeedback: {
      q_int_01: {
        questionId: 'q_int_01',
        questionText: 'How would you architect a zero-downtime migration of a mission-critical web application from a legacy monolith to a micro-frontend architecture?',
        notes: 'Outstanding breakdown. Addressed fallback strategies and bundle size isolation effortlessly.',
        rating: 5
      },
      q_int_03: {
        questionId: 'q_int_03',
        questionText: 'How do you structure component design tokens and primitives to support 15+ engineering teams while maintaining strict WAI-ARIA accessibility compliance?',
        notes: 'Demonstrated WAI-ARIA pattern familiarity, keyboard focus rings, and axe-core CI integration.',
        rating: 5
      }
    },
    overallRecommendation: 'Strong Hire',
    overallObservations: 'One of the strongest frontend architect candidates I have evaluated this year. Highly recommended for immediate offer progression.',
    status: 'Submitted',
    submittedAt: '2025-05-06T11:15:00Z',
    lastUpdatedAt: '2025-05-06T11:15:00Z'
  },

  // Scorecard 2: Marcus Brody for David Kim (Round 2) - SUBMITTED
  {
    id: 'sc_marcus_dkim_01',
    interviewId: 'int_david_kim_01',
    interviewerId: 'usr_marcus_brody',
    interviewerName: 'Marcus Brody',
    interviewerEmail: 'm.brody@meritmap.io',
    interviewerRole: 'Principal Systems Architect',
    candidateId: 'cand_david_kim',
    criterionScores: {
      pos4_crit1: {
        criterionId: 'pos4_crit1',
        criterionName: 'Frontend Architecture & State Optimization',
        rating: 5,
        evidenceNotes: 'Phenomenal knowledge of browser rendering pipelines, INP/LCP optimization, and requestIdleCallback scheduling. He explained a complex memory leak diagnosis in Canvas with deep technical precision.',
        confidence: 'High'
      },
      pos4_crit2: {
        criterionId: 'pos4_crit2',
        criterionName: 'Enterprise Design System Leadership',
        rating: 4,
        evidenceNotes: 'Strong design system governance. Could have touched slightly more on responsive layout tokens for embedded mobile webviews, but overall very strong.',
        confidence: 'Medium'
      },
      pos4_crit3: {
        criterionId: 'pos4_crit3',
        criterionName: 'Technical Mentorship & Code Health Governance',
        rating: 5,
        evidenceNotes: 'Described rigorous lint rules, typecheck CI gates, and positive engineering culture standards.',
        confidence: 'High'
      }
    },
    questionFeedback: {
      q_int_02: {
        questionId: 'q_int_02',
        questionText: 'Can you walk through a scenario where you diagnosed and resolved an elusive Core Web Vitals INP (Interaction to Next Paint) latency spike in a high-traffic app?',
        notes: 'Walked through DevTools flamegraph analysis, yielding to main thread via scheduler API, and measured 60% INP improvement.',
        rating: 5
      }
    },
    overallRecommendation: 'Strong Hire',
    overallObservations: 'David possesses true principal-level craftsmanship. He balances high-level architecture with deep browser-internals awareness.',
    status: 'Submitted',
    submittedAt: '2025-05-06T11:20:00Z',
    lastUpdatedAt: '2025-05-06T11:20:00Z'
  },

  // Scorecard 3: Elena Rostova for Amara Okafor (Round 1) - SUBMITTED
  {
    id: 'sc_elena_aokafor_01',
    interviewId: 'int_amara_okafor_01',
    interviewerId: 'usr_elena_rostova',
    interviewerName: 'Elena Rostova',
    interviewerEmail: 'elena.rostova@meritmap.io',
    interviewerRole: 'Director of Product Design',
    candidateId: 'cand_amara_okafor',
    criterionScores: {
      pos2_crit1: {
        criterionId: 'pos2_crit1',
        criterionName: 'Multi-Platform Design Systems',
        rating: 5,
        evidenceNotes: 'Amara is a master of multi-brand token hierarchies. Her work on semantic light/dark mode color palettes and spacing grids is impeccable.',
        confidence: 'High'
      },
      pos2_crit2: {
        criterionId: 'pos2_crit2',
        criterionName: 'Design-Engineering Collaboration',
        rating: 5,
        evidenceNotes: 'She demonstrated exceptional patience and proactive alignment sessions with engineering leads.',
        confidence: 'High'
      }
    },
    questionFeedback: {
      q_int_06: {
        questionId: 'q_int_06',
        questionText: 'Can you walk through your process for defining semantic token layers that scale across web, iOS, and Android dark mode?',
        notes: 'Incredible clarity on 3-tier token architecture and automated Style Dictionary exports.',
        rating: 5
      }
    },
    overallRecommendation: 'Strong Hire',
    overallObservations: 'Amara will instantly elevate our enterprise UI standards. A standout design leader.',
    status: 'Submitted',
    submittedAt: '2025-05-05T14:15:00Z',
    lastUpdatedAt: '2025-05-05T14:15:00Z'
  },

  // Scorecard 4: Jordan Hayes for Amara Okafor (Round 1) - SUBMITTED (DIVERGENCE)
  {
    id: 'sc_jordan_aokafor_01',
    interviewId: 'int_amara_okafor_01',
    interviewerId: 'usr_jordan_hayes',
    interviewerName: 'Jordan Hayes',
    interviewerEmail: 'j.hayes@meritmap.io',
    interviewerRole: 'Engineering Manager, Frontend',
    candidateId: 'cand_amara_okafor',
    criterionScores: {
      pos2_crit1: {
        criterionId: 'pos2_crit1',
        criterionName: 'Multi-Platform Design Systems',
        rating: 4,
        evidenceNotes: 'Solid tokens structure in Figma. High visual quality.',
        confidence: 'High'
      },
      pos2_crit2: {
        criterionId: 'pos2_crit2',
        criterionName: 'Design-Engineering Collaboration',
        rating: 3,
        evidenceNotes: 'Good intent, but Amara has limited experience using browser DevTools or Git to inspect live CSS variables. She relied on developers to resolve technical token mismatches.',
        confidence: 'High'
      }
    },
    questionFeedback: {
      q_int_07: {
        questionId: 'q_int_07',
        questionText: 'How do you handle edge cases where developer components deviate from Figma specifications due to legacy framework constraints?',
        notes: 'Shared honest answers on resolving differences through meetings, but lacked hands-on code inspection examples.',
        rating: 3
      }
    },
    overallRecommendation: 'Hire',
    overallObservations: 'Very strong designer. As long as we have solid front-end liaisons to assist with token ingestion, she will excel.',
    status: 'Submitted',
    submittedAt: '2025-05-05T14:30:00Z',
    lastUpdatedAt: '2025-05-05T14:30:00Z'
  },

  // Scorecard 5: Dr. Aris Thorne for Elena Rostova (Round 3) - SUBMITTED
  {
    id: 'sc_aris_erostova_01',
    interviewId: 'int_elena_rostova_01',
    interviewerId: 'usr_aris_thorne',
    interviewerName: 'Dr. Aris Thorne',
    interviewerEmail: 'aris.thorne@meritmap.io',
    interviewerRole: 'Staff AI Research Scientist',
    candidateId: 'cand_elena_rostova',
    criterionScores: {
      pos3_crit1: {
        criterionId: 'pos3_crit1',
        criterionName: 'Model Reasoning & Alignment Rigor',
        rating: 5,
        evidenceNotes: 'Elena designed a brilliant synthetic dataset generation pipeline for testing multi-step arithmetic reasoning. Her grasp of inter-annotator Fleiss Kappa metrics was outstanding.',
        confidence: 'High'
      }
    },
    questionFeedback: {
      q_int_08: {
        questionId: 'q_int_08',
        questionText: 'How do you design a synthetic evaluation benchmark that reliably catches hallucinated numerical reasoning without false positives?',
        notes: 'Rigorous mathematical formulation and edge-case boundary checks.',
        rating: 5
      }
    },
    overallRecommendation: 'Strong Hire',
    overallObservations: 'Exceptional AI researcher. Clear hire.',
    status: 'Submitted',
    submittedAt: '2025-05-10T12:45:00Z',
    lastUpdatedAt: '2025-05-10T12:45:00Z'
  }
];
