import { Position, EvaluationCriterion, PositionStatus, EmploymentType, WorkplaceType } from '../types';
import { registerHiringStateResetter } from './hiringStateRegistry';

const STORAGE_KEY = 'meritmap_positions_store_v2';

export const suggestedCriteriaCatalog: Omit<EvaluationCriterion, 'id' | 'order'>[] = [
  {
    name: 'Technical Skills',
    description: 'Demonstrated mastery of required core technologies, architecture patterns, and clean code principles.',
    weight: 25,
    mandatory: true,
    evidenceGuidance: 'Code reviews, take-home system lab, GitHub contributions, architectural whiteboarding session.'
  },
  {
    name: 'Relevant Experience',
    description: 'Direct track record solving domain-specific scaling, reliability, or product complexity challenges.',
    weight: 20,
    mandatory: true,
    evidenceGuidance: 'Past project impact metrics, complexity of systems owned, tenure in high-scale environments.'
  },
  {
    name: 'Problem Solving & Reasoning',
    description: 'Ability to deconstruct ambiguous technical problems, identify edge cases, and reason from first principles.',
    weight: 20,
    mandatory: true,
    evidenceGuidance: 'Live diagnostic debugging scenario, tradeoff articulation during system architecture design.'
  },
  {
    name: 'Communication & Collaboration',
    description: 'Clear, concise verbal and written communication. High empathy in technical alignment and cross-functional work.',
    weight: 15,
    mandatory: false,
    evidenceGuidance: 'Clarity in explaining technical tradeoffs, cross-functional interview feedback, documentation examples.'
  },
  {
    name: 'Domain Knowledge',
    description: 'Deep understanding of enterprise B2B SaaS workflows, compliance, distributed data models, or ML pipelines.',
    weight: 10,
    mandatory: false,
    evidenceGuidance: 'Familiarity with industry-standard protocols, latency constraints, and operational excellence.'
  },
  {
    name: 'Leadership & Mentorship',
    description: 'Capacity to elevate engineering standards, mentor junior team members, and drive alignment across squads.',
    weight: 5,
    mandatory: false,
    evidenceGuidance: 'Track record of growing peers, leading RFC processes, establishing team-wide engineering best practices.'
  },
  {
    name: 'Cultural Contribution & Value Alignment',
    description: 'Constructive mindset, curiosity, accountability, feedback receptivity, and dedication to inclusive teams.',
    weight: 5,
    mandatory: false,
    evidenceGuidance: 'Behavioral responses regarding handling failures, feedback loops, and teamwork under pressure.'
  }
];

export const initialSeedPositions: Position[] = [
  {
    id: 'pos_01',
    title: 'Staff Distributed Systems Engineer',
    department: 'Core Infrastructure',
    employmentType: 'Full-time',
    workplaceType: 'Hybrid',
    location: 'San Francisco, CA (Hybrid)',
    minExperience: 7,
    maxExperience: 12,
    vacancies: 2,
    hiringManager: {
      name: 'Elena Rostova',
      email: 'elena.rostova@acmetech.io',
      role: 'VP of Engineering',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=256'
    },
    description: 'Lead the design, implementation, and operational excellence of our global consensus and real-time streaming infrastructure. You will architect high-throughput services handling billions of daily events.',
    summary: 'Senior technical leadership role driving core distributed systems primitives, low-latency replication, and high-availability storage engines.',
    responsibilities: [
      'Design fault-tolerant, horizontally scalable consensus and caching clusters across multi-cloud regions.',
      'Optimize p99 latency and storage efficiency for high-throughput streaming pipelines.',
      'Mentor senior engineers and define company-wide RFC and architectural review standards.',
      'Participate in on-call escalations for tier-0 infrastructure components.'
    ],
    qualifications: [
      '7+ years experience in distributed systems, network programming, or database internals.',
      'Deep mastery of Go, Rust, or C++ in high-concurrency production environments.',
      'Production experience with Raft/Paxos consensus, Kafka, Kubernetes, and gRPC.',
      'Proven track record scaling services past 100k QPS with single-digit millisecond latency.'
    ],
    preferredQualifications: [
      'Prior contributions to open-source distributed storage or database engines.',
      'Experience with eBPF profiling, Linux kernel network stack tuning, and NVMe optimization.'
    ],
    requiredSkills: ['Go', 'Raft Consensus', 'Kubernetes', 'gRPC', 'Distributed Storage', 'Linux Internals'],
    preferredSkills: ['Rust', 'eBPF', 'Kafka Streams', 'Terraform'],
    evaluationCriteria: [
      {
        id: 'crit_1',
        name: 'Distributed Systems Architecture',
        description: 'Ability to design partition-tolerant, highly available distributed data engines and reason about consensus.',
        weight: 35,
        mandatory: true,
        evidenceGuidance: 'Live architecture whiteboarding on cross-region replication lag, network partitions, and data loss prevention.',
        order: 1
      },
      {
        id: 'crit_2',
        name: 'Concurrency & Performance Optimization',
        description: 'Mastery of lock-free data structures, goroutine memory models, CPU profiling, and zero-allocation code.',
        weight: 25,
        mandatory: true,
        evidenceGuidance: 'Take-home lab review: latency profiling under simulated contention and memory leak diagnostics.',
        order: 2
      },
      {
        id: 'crit_3',
        name: 'Operational Excellence & Reliability',
        description: 'Pragmatic understanding of observability, graceful degradation, circuit breaking, and incident retrospectives.',
        weight: 20,
        mandatory: true,
        evidenceGuidance: 'Discussion of past production outages, remediation strategies, and SLI/SLO design.',
        order: 3
      },
      {
        id: 'crit_4',
        name: 'Technical Leadership & Mentorship',
        description: 'Lifting team velocity, reviewing design docs, and guiding career growth for mid-level and senior engineers.',
        weight: 10,
        mandatory: false,
        evidenceGuidance: 'Specific examples of leading complex technical initiatives through cross-squad consensus.',
        order: 4
      },
      {
        id: 'crit_5',
        name: 'Communication & Collaboration',
        description: 'Succinct technical writing, clear verbal explanations, and receptive feedback posture.',
        weight: 10,
        mandatory: false,
        evidenceGuidance: 'Quality of written RFC samples and behavioral debrief from interviewer panel.',
        order: 5
      }
    ],
    status: 'Open',
    candidatesCount: 38,
    interviewingCount: 6,
    createdAt: '2025-04-10T10:00:00Z',
    updatedAt: '2025-05-14T08:30:00Z',
    type: 'Full-time',
    experienceLevel: 'Staff (7+ Yrs)',
    lastUpdated: '12m ago'
  },
  {
    id: 'pos_02',
    title: 'Lead AI / ML Research Scientist',
    department: 'Applied AI & Reasoning',
    employmentType: 'Full-time',
    workplaceType: 'On-site',
    location: 'New York, NY (On-site)',
    minExperience: 8,
    maxExperience: 14,
    vacancies: 1,
    hiringManager: {
      name: 'Dr. Marcus Vance',
      email: 'm.vance@acmetech.io',
      role: 'Head of AI Research',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256'
    },
    description: 'Drive fundamental research and applied agentic architectures for automated reasoning, rubric evaluation, and contextual synthesis models.',
    summary: 'Lead AI researcher driving structured knowledge extraction, RLHF alignment, and multi-agent coordination frameworks.',
    responsibilities: [
      'Lead fine-tuning and alignment research for LLM reasoning models on structured evaluation benchmarks.',
      'Develop novel evaluation metrics and confidence calibrators to eliminate hallucination in candidate assessment.',
      'Publish state-of-the-art findings at leading ML conferences (NeurIPS, ICML, ACL).'
    ],
    qualifications: [
      'PhD or equivalent research track record in Computer Science, Machine Learning, or Computational Linguistics.',
      '8+ years conducting applied NLP/LLM research with demonstrated peer-reviewed publications.',
      'Strong proficiency in PyTorch, DeepSpeed/vLLM, Megatron, and CUDA performance optimization.'
    ],
    preferredQualifications: [
      'Experience building autonomous multi-agent reasoning chains or neuro-symbolic logic frameworks.'
    ],
    requiredSkills: ['PyTorch', 'LLM Alignment', 'Agentic Systems', 'Distributed Training', 'CUDA'],
    preferredSkills: ['DeepSpeed', 'vLLM', 'RLHF', 'LangGraph'],
    evaluationCriteria: [
      {
        id: 'crit_1',
        name: 'Mathematical Rigor & ML Foundation',
        description: 'Deep understanding of optimization dynamics, transformer architectures, and loss formulations.',
        weight: 35,
        mandatory: true,
        evidenceGuidance: 'Technical deep-dive on past research papers and mathematical problem decomposition.',
        order: 1
      },
      {
        id: 'crit_2',
        name: 'Applied LLM Alignment & Reasoning',
        description: 'Hands-on ability to calibrate model outputs, design reward models, and evaluate zero-shot reasoning benchmarks.',
        weight: 30,
        mandatory: true,
        evidenceGuidance: 'Lab assignment evaluating model hallucination reduction and prompt calibration.',
        order: 2
      },
      {
        id: 'crit_3',
        name: 'Distributed Training & Systems Scaling',
        description: 'Familiarity with tensor parallelism, pipeline parallelism, and GPU memory optimization.',
        weight: 20,
        mandatory: true,
        evidenceGuidance: 'System architecture questions on multi-node GPU cluster utilization.',
        order: 3
      },
      {
        id: 'crit_4',
        name: 'Scientific Communication',
        description: 'Ability to explain complex ML breakthroughs to engineering and product stakeholders.',
        weight: 15,
        mandatory: false,
        evidenceGuidance: 'Research presentation to the AI engineering team.',
        order: 4
      }
    ],
    status: 'Open',
    candidatesCount: 29,
    interviewingCount: 5,
    createdAt: '2025-04-15T09:00:00Z',
    updatedAt: '2025-05-14T07:15:00Z',
    type: 'Full-time',
    experienceLevel: 'Lead (8+ Yrs)',
    lastUpdated: '45m ago'
  },
  {
    id: 'pos_03',
    title: 'Principal Product Designer',
    department: 'Product Experience',
    employmentType: 'Full-time',
    workplaceType: 'Remote',
    location: 'Remote (US / Canada)',
    minExperience: 9,
    maxExperience: 15,
    vacancies: 1,
    hiringManager: {
      name: 'Siddharth Patel',
      email: 's.patel@acmetech.io',
      role: 'Head of Product Design',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=256'
    },
    description: 'Champion the end-to-end product design experience across MeritMap web applications, design systems, and complex analytical workflows.',
    summary: 'Lead visionary for enterprise SaaS experience design, data visualization, and accessibility.',
    responsibilities: [
      'Define systemic design patterns for complex data tables, rubrics, and intelligence dashboards.',
      'Collaborate closely with product leaders and executive stakeholders on quarterly UX roadmaps.',
      'Maintain and evolve the Figma design token ecosystem and accessibility standards (WCAG AAA).'
    ],
    qualifications: [
      '9+ years designing high-craft enterprise B2B SaaS software or productivity platforms.',
      'World-class portfolio demonstrating systems thinking, visual elegance, and information hierarchy.',
      'Mastery of Figma, interactive prototyping, and component lifecycle management.'
    ],
    preferredQualifications: [
      'Working knowledge of HTML, CSS/Design tokens, and React component mechanics.'
    ],
    requiredSkills: ['Enterprise UX', 'Figma', 'Design Ops', 'User Research', 'Design Systems'],
    preferredSkills: ['Framer', 'Accessibility WCAG', 'CSS Tokens', 'Motion Design'],
    evaluationCriteria: [
      {
        id: 'crit_1',
        name: 'Product & Systems Design Craft',
        description: 'Excellence in information architecture, typography, hierarchy, and scalable design token systems.',
        weight: 40,
        mandatory: true,
        evidenceGuidance: 'Portfolio walkthrough examining complexity reduction in enterprise workflows.',
        order: 1
      },
      {
        id: 'crit_2',
        name: 'User Research & Evidence-Based UX',
        description: 'Ability to conduct customer interviews, extract actionable insights, and validate usability.',
        weight: 25,
        mandatory: true,
        evidenceGuidance: 'Case study review of quantitative and qualitative design validation.',
        order: 2
      },
      {
        id: 'crit_3',
        name: 'Cross-functional Collaboration',
        description: 'Effective partnership with engineering and product management to ship high-fidelity software.',
        weight: 20,
        mandatory: true,
        evidenceGuidance: 'Interviews with engineering leads and product management partners.',
        order: 3
      },
      {
        id: 'crit_4',
        name: 'Strategic Vision & Storytelling',
        description: 'Articulating product vision and influencing executive stakeholders through design artifacts.',
        weight: 15,
        mandatory: false,
        evidenceGuidance: 'Executive presentation and roadmap alignment exercise.',
        order: 4
      }
    ],
    status: 'Open',
    candidatesCount: 24,
    interviewingCount: 4,
    createdAt: '2025-04-20T11:00:00Z',
    updatedAt: '2025-05-13T16:00:00Z',
    type: 'Full-time',
    experienceLevel: 'Principal (9+ Yrs)',
    lastUpdated: '2h ago'
  },
  {
    id: 'pos_04',
    title: 'Senior Frontend Platform Architect',
    department: 'Web Foundations',
    employmentType: 'Full-time',
    workplaceType: 'Hybrid',
    location: 'San Francisco, CA (Hybrid)',
    minExperience: 5,
    maxExperience: 9,
    vacancies: 2,
    hiringManager: {
      name: 'Sarah Lin',
      email: 'sarah.lin@acmetech.io',
      role: 'Staff Frontend Lead',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=256'
    },
    description: 'Architect performant, modular web architecture using TypeScript, React 19, modern bundlers, and resilient caching layers.',
    summary: 'Core web architect responsible for client performance, state synchronization, and component architecture.',
    responsibilities: [
      'Design modular front-end architecture and enforce TypeScript strictness and performance budgets.',
      'Build reusable, accessible UI component primitives with zero external bloat.',
      'Optimize bundle loading, hydration times, and Core Web Vitals across the platform.'
    ],
    qualifications: [
      '5+ years building production React / TypeScript applications at enterprise scale.',
      'Deep mastery of modern JavaScript, DOM rendering performance, CSS architecture, and Webpack/Vite.',
      'Experience with WebSocket real-time feeds, optimistic UI updates, and client state caching.'
    ],
    preferredQualifications: [
      'Experience with micro-frontend architectures, AST codemods, or design system packages.'
    ],
    requiredSkills: ['TypeScript', 'React 19', 'Web Vitals', 'Design Systems', 'State Architecture'],
    preferredSkills: ['Webpack', 'WebSockets', 'Jest/RTL', 'Performance Profiling'],
    evaluationCriteria: [
      {
        id: 'crit_1',
        name: 'TypeScript & React Architecture',
        description: 'Expertise in modern React patterns, custom hooks, typed interfaces, and clean component decomposition.',
        weight: 35,
        mandatory: true,
        evidenceGuidance: 'Live technical architecture session: designing a resilient real-time state synchronization layer.',
        order: 1
      },
      {
        id: 'crit_2',
        name: 'Frontend Performance & Profiling',
        description: 'Ability to debug render bottlenecks, bundle bloat, memory leaks, and layout thrashing.',
        weight: 25,
        mandatory: true,
        evidenceGuidance: 'Code review exercise analyzing performance bottlenecks in a sample repository.',
        order: 2
      },
      {
        id: 'crit_3',
        name: 'CSS Craft & Design Token Systems',
        description: 'Building accessible, semantic, and fluid interfaces without relying on bloated utility frameworks.',
        weight: 20,
        mandatory: true,
        evidenceGuidance: 'UI implementation test with pixel-precise responsive layouts and keyboard navigation.',
        order: 3
      },
      {
        id: 'crit_4',
        name: 'Testing & Engineering Rigor',
        description: 'Commitment to automated testing, CI/CD pipelines, and defensive coding practices.',
        weight: 20,
        mandatory: false,
        evidenceGuidance: 'Unit & integration test design discussion.',
        order: 4
      }
    ],
    status: 'Paused',
    candidatesCount: 19,
    interviewingCount: 5,
    createdAt: '2025-04-22T14:00:00Z',
    updatedAt: '2025-05-14T09:42:00Z',
    type: 'Full-time',
    experienceLevel: 'Senior (5+ Yrs)',
    lastUpdated: '4h ago'
  },
  {
    id: 'pos_05',
    title: 'Director of Product Management (Enterprise)',
    department: 'Enterprise Platform',
    employmentType: 'Full-time',
    workplaceType: 'Hybrid',
    location: 'New York, NY (Hybrid)',
    minExperience: 10,
    maxExperience: 16,
    vacancies: 1,
    hiringManager: {
      name: 'David Sterling',
      email: 'd.sterling@acmetech.io',
      role: 'VP of Product',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=256'
    },
    description: 'Lead enterprise strategy, customer discovery with Fortune 500 talent teams, and drive the long-term MeritMap product vision.',
    summary: 'Executive product leader defining enterprise monetization, compliance integrations, and automated evaluation workflows.',
    responsibilities: [
      'Drive overall enterprise product strategy, pricing, and packaging for multi-thousand seat accounts.',
      'Partner with enterprise sales and customer success to close key lighthouse customers.',
      'Lead a squad of 4 product managers, establishing rigorous product discovery and outcome measurement.'
    ],
    qualifications: [
      '10+ years product management experience with at least 5 years in high-growth B2B enterprise SaaS.',
      'Demonstrated success scaling products from $10M to $50M+ ARR.',
      'Exceptional analytical, communication, and executive stakeholder management skills.'
    ],
    preferredQualifications: [
      'Domain experience in HRTech, ATS platforms, or AI workflow intelligence.'
    ],
    requiredSkills: ['B2B SaaS Growth', 'Roadmapping', 'GTM Strategy', 'Enterprise Sales Eng'],
    preferredSkills: ['ATS Integrations', 'SOC2 Compliance', 'Pricing Strategy', 'User Research'],
    evaluationCriteria: [
      {
        id: 'crit_1',
        name: 'Enterprise SaaS Product Strategy',
        description: 'Ability to translate complex customer needs into clear, differentiated product roadmaps.',
        weight: 35,
        mandatory: true,
        evidenceGuidance: 'Strategic case study: prioritizing enterprise feature requests against growth targets.',
        order: 1
      },
      {
        id: 'crit_2',
        name: 'Commercial Acumen & GTM Partnership',
        description: 'Demonstrated collaboration with enterprise sales teams to unlock major accounts and contract expansion.',
        weight: 25,
        mandatory: true,
        evidenceGuidance: 'Examples of enterprise customer negotiations and roadmap commitments.',
        order: 2
      },
      {
        id: 'crit_3',
        name: 'Team Leadership & Product Culture',
        description: 'Coaching product managers and establishing a culture of outcome-focused delivery.',
        weight: 25,
        mandatory: true,
        evidenceGuidance: 'Interviews with cross-functional PMs and engineering directors.',
        order: 3
      },
      {
        id: 'crit_4',
        name: 'Executive Communication',
        description: 'Clear, crisp board-level synthesis and storytelling.',
        weight: 15,
        mandatory: false,
        evidenceGuidance: 'Presentation to executive hiring committee.',
        order: 4
      }
    ],
    status: 'Draft',
    candidatesCount: 14,
    interviewingCount: 4,
    createdAt: '2025-05-01T12:00:00Z',
    updatedAt: '2025-05-13T14:10:00Z',
    type: 'Full-time',
    experienceLevel: 'Director (10+ Yrs)',
    lastUpdated: '1d ago'
  }
];

class PositionsService {
  /**
   * Phase 0: after the hiring state is reset this service is inert. Reads return nothing and
   * writes are skipped, so legacy localStorage data is neither shown nor overwritten.
   */
  private memoryCleared = false;

  constructor() {
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.memoryCleared = true;
  }

  private loadFromStorage(): Position[] {
    if (this.memoryCleared) return [];
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        this.saveToStorage(initialSeedPositions);
        return initialSeedPositions;
      }
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        this.saveToStorage(initialSeedPositions);
        return initialSeedPositions;
      }
      return parsed;
    } catch (e) {
      console.warn('Failed to load positions from storage, returning seed data.', e);
      return initialSeedPositions;
    }
  }

  private saveToStorage(positions: Position[]): void {
    if (this.memoryCleared) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
    } catch (e) {
      console.error('Failed to save positions to storage', e);
    }
  }

  public getPositions(): Position[] {
    return this.loadFromStorage();
  }

  public getPositionById(id: string): Position | undefined {
    const list = this.getPositions();
    return list.find((p) => p.id === id);
  }

  public createPosition(
    data: Omit<Position, 'id' | 'createdAt' | 'updatedAt' | 'candidatesCount' | 'interviewingCount'> &
      Partial<Pick<Position, 'candidatesCount' | 'interviewingCount'>>
  ): Position {
    const list = this.getPositions();
    const now = new Date().toISOString();
    const newId = `pos_${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 4)}`;

    const newPosition: Position = {
      ...data,
      id: newId,
      candidatesCount: data.candidatesCount ?? 0,
      interviewingCount: data.interviewingCount ?? 0,
      createdAt: now,
      updatedAt: now,
      type: data.employmentType,
      experienceLevel: `${data.minExperience}-${data.maxExperience} Yrs`,
      lastUpdated: 'Just now'
    };

    const updatedList = [newPosition, ...list];
    this.saveToStorage(updatedList);
    return newPosition;
  }

  public updatePosition(id: string, updates: Partial<Position>): Position | undefined {
    const list = this.getPositions();
    const index = list.findIndex((p) => p.id === id);
    if (index === -1) return undefined;

    const now = new Date().toISOString();
    const existing = list[index];

    const updated: Position = {
      ...existing,
      ...updates,
      id: existing.id, // prevent changing ID
      updatedAt: now,
      lastUpdated: 'Just now'
    };

    if (updates.minExperience !== undefined || updates.maxExperience !== undefined) {
      const min = updates.minExperience ?? existing.minExperience;
      const max = updates.maxExperience ?? existing.maxExperience;
      updated.experienceLevel = `${min}-${max} Yrs`;
    }

    if (updates.employmentType) {
      updated.type = updates.employmentType;
    }

    list[index] = updated;
    this.saveToStorage(list);
    return updated;
  }

  public duplicatePosition(id: string): Position | undefined {
    const existing = this.getPositionById(id);
    if (!existing) return undefined;

    const now = new Date().toISOString();
    const newId = `pos_${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 4)}`;

    const duplicated: Position = {
      ...existing,
      id: newId,
      title: `${existing.title} (Copy)`,
      status: 'Draft',
      candidatesCount: 0,
      interviewingCount: 0,
      createdAt: now,
      updatedAt: now,
      lastUpdated: 'Just now',
      evaluationCriteria: existing.evaluationCriteria.map((c, idx) => ({
        ...c,
        id: `crit_${Date.now()}_${idx}`
      }))
    };

    const list = this.getPositions();
    const updatedList = [duplicated, ...list];
    this.saveToStorage(updatedList);
    return duplicated;
  }

  public updatePositionStatus(id: string, status: PositionStatus): Position | undefined {
    return this.updatePosition(id, { status });
  }

  public deletePosition(id: string): boolean {
    const list = this.getPositions();
    const filtered = list.filter((p) => p.id !== id);
    if (filtered.length === list.length) return false;
    this.saveToStorage(filtered);
    return true;
  }

  public getSuggestedCriteria(): EvaluationCriterion[] {
    return suggestedCriteriaCatalog.map((item, idx) => ({
      ...item,
      id: `sug_crit_${Date.now()}_${idx}`,
      order: idx + 1
    }));
  }

  public resetToDefaults(): Position[] {
    if (this.memoryCleared) return [];
    this.saveToStorage(initialSeedPositions);
    return initialSeedPositions;
  }
}

export const positionsService = new PositionsService();
