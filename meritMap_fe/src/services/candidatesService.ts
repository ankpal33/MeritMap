import {
  Candidate,
  CandidateActivity,
  CandidateEvidence,
  ApplicationStatus,
  VerificationStatus,
  CVProcessingStatus
} from '../types';
import { positionsService } from './positionsService';
import { documentStorageService } from './documentStorageService';
import { candidateEvidenceService } from './candidateEvidenceService';
import { registerHiringStateResetter } from './hiringStateRegistry';

const CANDIDATES_STORAGE_KEY = 'meritmap_candidates_store_v3';
const ACTIVITIES_STORAGE_KEY = 'meritmap_activities_store_v3';
const EVIDENCES_STORAGE_KEY = 'meritmap_evidences_store_v3';

export const initialSeedCandidates: Candidate[] = [
  {
    id: 'cand_david_kim',
    fullName: 'David Kim',
    email: 'david.kim@example.com',
    phone: '+1 (415) 555-0192',
    designation: 'Senior Frontend Platform Architect',
    currentCompany: 'WebFoundry Technologies',
    totalExperience: 7,
    location: 'San Francisco, CA',
    linkedInUrl: 'https://linkedin.com/in/davidkim-architect',
    portfolioUrl: 'https://github.com/davidkim-dev',
    positionId: 'pos_04',
    positionTitle: 'Senior Frontend Platform Architect',
    positionDepartment: 'Web Foundations',
    applicationStatus: 'Interviewing',
    cvProcessingStatus: 'Completed',
    verificationStatus: 'Verified',
    createdAt: '2025-05-02T10:30:00Z',
    updatedAt: '2025-05-14T09:42:00Z',
    name: 'David Kim',
    role: 'Senior Frontend Platform Architect',
    department: 'Web Foundations',
    stage: 'Interviewing',
    appliedDate: 'May 02, 2025',
    experienceYears: 7,
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=256',
    extractedProfile: {
      summary: 'Frontend architect with 7+ years scaling modular TypeScript/React applications, micro-frontends, and client-side performance optimization.',
      experiences: [
        {
          id: 'exp_dk_1',
          company: 'WebFoundry Technologies',
          designation: 'Staff Frontend Engineer',
          startDate: '2021',
          endDate: 'Present',
          isCurrent: true,
          location: 'San Francisco, CA',
          responsibilities: [
            'Architected company-wide design system and component primitives in React 19 / TypeScript.',
            'Reduced Core Web Vitals LCP by 42% and bundle payload by 1.2MB across web properties.',
            'Mentored 8 mid-level and senior engineers on state synchronization and RFC architecture.'
          ],
          achievements: ['Awarded Engineering Excellence 2024 for zero-downtime architecture migration.'],
          extractionState: 'Extracted'
        },
        {
          id: 'exp_dk_2',
          company: 'CloudCanvas Inc.',
          designation: 'Senior UI Engineer',
          startDate: '2018',
          endDate: '2021',
          isCurrent: false,
          location: 'San Francisco, CA',
          responsibilities: [
            'Built real-time collaborative canvas tools using WebSockets and Canvas API.',
            'Implemented automated bundle analysis and CI performance gating.'
          ],
          achievements: ['Scaled web client from 50k to 500k DAU with 99.98% crash-free sessions.'],
          extractionState: 'Extracted'
        }
      ],
      education: [
        {
          id: 'edu_dk_1',
          institution: 'University of California, Berkeley',
          qualification: 'B.S.',
          specialization: 'Electrical Engineering & Computer Science',
          graduationYear: '2018',
          extractionState: 'Extracted'
        }
      ],
      skills: [
        { id: 'sk_dk_1', name: 'TypeScript', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_dk_2', name: 'React 19', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_dk_3', name: 'Web Vitals', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_dk_4', name: 'Design Systems', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_dk_5', name: 'Micro-frontends', category: 'Tools & Frameworks', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_dk_6', name: 'State Architecture', category: 'Domain', source: 'Recruiter Added', verificationStatus: 'Verified' }
      ],
      certifications: ['AWS Certified Developer Associate'],
      rawTextPreview: 'David Kim\nSenior Frontend Platform Architect\nSan Francisco, CA • david.kim@example.com\n\nExperience: Staff Frontend Engineer at WebFoundry Technologies (2021-Present)...',
      extractionConfidence: 'High'
    }
  },
  {
    id: 'cand_amara_okafor',
    fullName: 'Amara Okafor',
    email: 'amara.okafor@example.com',
    phone: '+1 (416) 555-8831',
    designation: 'Principal Product Designer',
    currentCompany: 'OmniDesign Systems',
    totalExperience: 10,
    location: 'Toronto, Canada',
    linkedInUrl: 'https://linkedin.com/in/amara-okafor-design',
    portfolioUrl: 'https://amaraokafor.design',
    positionId: 'pos_03',
    positionTitle: 'Principal Product Designer',
    positionDepartment: 'Product Experience',
    applicationStatus: 'Decision Pending',
    cvProcessingStatus: 'Completed',
    verificationStatus: 'Verified',
    createdAt: '2025-04-28T14:15:00Z',
    updatedAt: '2025-05-13T16:00:00Z',
    name: 'Amara Okafor',
    role: 'Principal Product Designer',
    department: 'Product Experience',
    stage: 'Decision Pending',
    appliedDate: 'Apr 28, 2025',
    experienceYears: 10,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
    extractedProfile: {
      summary: 'Principal product designer with 10 years experience leading enterprise UX, complex data systems, and design ops.',
      experiences: [
        {
          id: 'exp_ao_1',
          company: 'OmniDesign Systems',
          designation: 'Principal Product Designer',
          startDate: '2020',
          endDate: 'Present',
          isCurrent: true,
          location: 'Toronto, Canada',
          responsibilities: [
            'Led enterprise redesign of analytics dashboards used by 200+ Fortune 500 customers.',
            'Established company-wide design tokens and accessibility guidelines reaching WCAG AAA.',
            'Partnered with VP of Product on quarterly vision prototypes and usability research.'
          ],
          achievements: ['Shortened complex workflow completion time by 48% across enterprise suite.'],
          extractionState: 'Extracted'
        }
      ],
      education: [
        {
          id: 'edu_ao_1',
          institution: 'University of Waterloo',
          qualification: 'Bachelor of Design (BDes)',
          specialization: 'Human-Computer Interaction',
          graduationYear: '2015',
          extractionState: 'Extracted'
        }
      ],
      skills: [
        { id: 'sk_ao_1', name: 'Enterprise UX', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_ao_2', name: 'Figma', category: 'Tools & Frameworks', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_ao_3', name: 'Design Ops', category: 'Domain', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_ao_4', name: 'User Research', category: 'Domain', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_ao_5', name: 'Design Systems', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' }
      ],
      certifications: ['Nielsen Norman Group UX Master Certified'],
      rawTextPreview: 'Amara Okafor\nPrincipal Product Designer\nToronto, Canada • amara.okafor@example.com\n\nExperience: Principal Product Designer at OmniDesign Systems...',
      extractionConfidence: 'High'
    }
  },
  {
    id: 'cand_michael_chen',
    fullName: 'Michael Chen',
    email: 'm.chen@example.com',
    phone: '+1 (212) 555-7744',
    designation: 'Lead AI / ML Research Scientist',
    currentCompany: 'Synthetica AI Research',
    totalExperience: 8,
    location: 'New York, NY',
    linkedInUrl: 'https://linkedin.com/in/michaelchen-ml',
    portfolioUrl: 'https://github.com/mchen-ai',
    positionId: 'pos_02',
    positionTitle: 'Lead AI / ML Research Scientist',
    positionDepartment: 'Applied AI & Reasoning',
    applicationStatus: 'Interviewing',
    cvProcessingStatus: 'Completed',
    verificationStatus: 'Verified',
    createdAt: '2025-05-04T11:00:00Z',
    updatedAt: '2025-05-14T07:15:00Z',
    name: 'Michael Chen',
    role: 'Lead AI / ML Research Scientist',
    department: 'Applied AI & Reasoning',
    stage: 'Interviewing',
    appliedDate: 'May 04, 2025',
    experienceYears: 8,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256',
    extractedProfile: {
      summary: 'PhD AI researcher specializing in LLM alignment, RLHF, agentic reasoning chains, and distributed PyTorch training.',
      experiences: [
        {
          id: 'exp_mc_1',
          company: 'Synthetica AI Research',
          designation: 'Senior Research Scientist',
          startDate: '2020',
          endDate: 'Present',
          isCurrent: true,
          location: 'New York, NY',
          responsibilities: [
            'Led training and calibration of 70B parameter reasoning models on structured benchmarks.',
            'Implemented custom CUDA kernels and vLLM inference optimization pipelines.',
            'Published 4 first-author papers at NeurIPS and ICML.'
          ],
          achievements: ['Reduced evaluation hallucination rate by 31% on synthetic datasets.'],
          extractionState: 'Extracted'
        }
      ],
      education: [
        {
          id: 'edu_mc_1',
          institution: 'MIT',
          qualification: 'Ph.D.',
          specialization: 'Computer Science (Machine Learning)',
          graduationYear: '2020',
          extractionState: 'Extracted'
        }
      ],
      skills: [
        { id: 'sk_mc_1', name: 'PyTorch', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_mc_2', name: 'LLM Alignment', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_mc_3', name: 'Agentic Systems', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_mc_4', name: 'Distributed Training', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_mc_5', name: 'CUDA', category: 'Tools & Frameworks', source: 'CV Extracted', verificationStatus: 'Verified' }
      ],
      certifications: [],
      rawTextPreview: 'Michael Chen, Ph.D.\nLead AI / ML Research Scientist\nNew York, NY • m.chen@example.com\n\nEducation: Ph.D. in Computer Science, MIT (2020)...',
      extractionConfidence: 'High'
    }
  },
  {
    id: 'cand_sophia_patel',
    fullName: 'Sophia Patel',
    email: 'sophia.patel@example.com',
    phone: '+1 (206) 555-4321',
    designation: 'Staff Distributed Systems Engineer',
    currentCompany: 'Apex Cloud Platforms',
    totalExperience: 8,
    location: 'Seattle, WA',
    linkedInUrl: 'https://linkedin.com/in/sophiapatel-dist',
    positionId: 'pos_01',
    positionTitle: 'Staff Distributed Systems Engineer',
    positionDepartment: 'Core Infrastructure',
    applicationStatus: 'Shortlisted',
    cvProcessingStatus: 'Completed',
    verificationStatus: 'Verified',
    createdAt: '2025-05-08T09:00:00Z',
    updatedAt: '2025-05-14T08:30:00Z',
    name: 'Sophia Patel',
    role: 'Staff Distributed Systems Engineer',
    department: 'Core Infrastructure',
    stage: 'Shortlisted',
    appliedDate: 'May 08, 2025',
    experienceYears: 8,
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=256',
    extractedProfile: {
      summary: 'Distributed systems engineer with 8 years building low-latency consensus, Raft engines, and gRPC services in Go and Rust.',
      experiences: [
        {
          id: 'exp_sp_1',
          company: 'Apex Cloud Platforms',
          designation: 'Staff Systems Engineer',
          startDate: '2021',
          endDate: 'Present',
          isCurrent: true,
          location: 'Seattle, WA',
          responsibilities: [
            'Architected distributed metadata storage layer handling 120k QPS with sub-5ms p99 latency.',
            'Implemented custom Raft log compaction and snapshot replication across availability zones.'
          ],
          achievements: ['Zero data loss during three catastrophic region failover tests.'],
          extractionState: 'Extracted'
        }
      ],
      education: [
        {
          id: 'edu_sp_1',
          institution: 'University of Washington',
          qualification: 'B.S.',
          specialization: 'Computer Science & Engineering',
          graduationYear: '2017',
          extractionState: 'Extracted'
        }
      ],
      skills: [
        { id: 'sk_sp_1', name: 'Go', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_sp_2', name: 'Raft Consensus', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_sp_3', name: 'Kubernetes', category: 'Tools & Frameworks', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_sp_4', name: 'gRPC', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Verified' },
        { id: 'sk_sp_5', name: 'Distributed Storage', category: 'Domain', source: 'CV Extracted', verificationStatus: 'Verified' }
      ],
      certifications: ['Certified Kubernetes Administrator (CKA)'],
      rawTextPreview: 'Sophia Patel\nStaff Distributed Systems Engineer\nSeattle, WA • sophia.patel@example.com\n\nExperience: Staff Systems Engineer at Apex Cloud Platforms...',
      extractionConfidence: 'High'
    }
  },
  {
    id: 'cand_marcus_sterling',
    fullName: 'Marcus Sterling',
    email: 'm.sterling@example.com',
    phone: '+1 (617) 555-9012',
    designation: 'Director of Product Management (Enterprise)',
    currentCompany: 'Enterprise Nexus SaaS',
    totalExperience: 11,
    location: 'Boston, MA',
    linkedInUrl: 'https://linkedin.com/in/m-sterling-product',
    positionId: 'pos_05',
    positionTitle: 'Director of Product Management (Enterprise)',
    positionDepartment: 'Enterprise Platform',
    applicationStatus: 'CV Review',
    cvProcessingStatus: 'Completed',
    verificationStatus: 'Needs Review',
    createdAt: '2025-05-10T15:20:00Z',
    updatedAt: '2025-05-13T14:10:00Z',
    name: 'Marcus Sterling',
    role: 'Director of Product Management (Enterprise)',
    department: 'Enterprise Platform',
    stage: 'AI Reviewed',
    appliedDate: 'May 10, 2025',
    experienceYears: 11,
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=256',
    extractedProfile: {
      summary: 'Enterprise SaaS product leader with 11 years experience growing ARR, customer discovery, and GTM strategy.',
      experiences: [
        {
          id: 'exp_ms_1',
          company: 'Enterprise Nexus SaaS',
          designation: 'Group Product Manager',
          startDate: '2019',
          endDate: 'Present',
          isCurrent: true,
          location: 'Boston, MA',
          responsibilities: [
            'Managed a portfolio of 3 enterprise platform products contributing $28M ARR.',
            'Collaborated with sales and enterprise customers on enterprise compliance and security features.'
          ],
          achievements: ['Increased net revenue retention by 14% across enterprise tier.'],
          extractionState: 'Extracted'
        }
      ],
      education: [
        {
          id: 'edu_ms_1',
          institution: 'Harvard University',
          qualification: 'B.A.',
          specialization: 'Economics & Computer Science',
          graduationYear: '2014',
          extractionState: 'Extracted'
        }
      ],
      skills: [
        { id: 'sk_ms_1', name: 'B2B SaaS Growth', category: 'Domain', source: 'CV Extracted', verificationStatus: 'Extracted' },
        { id: 'sk_ms_2', name: 'Roadmapping', category: 'Domain', source: 'CV Extracted', verificationStatus: 'Extracted' },
        { id: 'sk_ms_3', name: 'GTM Strategy', category: 'Domain', source: 'CV Extracted', verificationStatus: 'Extracted' },
        { id: 'sk_ms_4', name: 'Enterprise Sales Eng', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Extracted' }
      ],
      certifications: ['Pragmatic Institute Certified (PMC-III)'],
      rawTextPreview: 'Marcus Sterling\nDirector of Product Management\nBoston, MA • m.sterling@example.com\n\nExperience: Group Product Manager at Enterprise Nexus SaaS...',
      extractionConfidence: 'High'
    }
  },
  {
    id: 'cand_elena_vasquez',
    fullName: 'Elena Vasquez',
    email: 'elena.v@example.com',
    phone: '+1 (512) 555-6677',
    designation: 'Senior Data Scientist',
    currentCompany: 'DataCore Analytics',
    totalExperience: 6,
    location: 'Austin, TX',
    linkedInUrl: 'https://linkedin.com/in/elena-vasquez-ds',
    positionId: 'pos_02',
    positionTitle: 'Lead AI / ML Research Scientist',
    positionDepartment: 'Applied AI & Reasoning',
    applicationStatus: 'New',
    cvProcessingStatus: 'Completed',
    verificationStatus: 'Unverified',
    createdAt: '2025-05-12T08:45:00Z',
    updatedAt: '2025-05-12T08:45:00Z',
    name: 'Elena Vasquez',
    role: 'Senior Data Scientist',
    department: 'Applied AI & Reasoning',
    stage: 'Applied',
    appliedDate: 'May 12, 2025',
    experienceYears: 6,
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=256',
    extractedProfile: {
      summary: 'Data scientist with 6 years experience in causal inference, experimentation platforms, and machine learning models in Python and SQL.',
      experiences: [
        {
          id: 'exp_ev_1',
          company: 'DataCore Analytics',
          designation: 'Senior Data Scientist',
          startDate: '2021',
          endDate: 'Present',
          isCurrent: true,
          location: 'Austin, TX',
          responsibilities: [
            'Designed automated A/B experimentation platforms and Bayesian metric estimators.',
            'Collaborated with product teams on user retention models.'
          ],
          achievements: ['Deployed real-time inference pipeline serving 15M daily requests.'],
          extractionState: 'Extracted'
        }
      ],
      education: [
        {
          id: 'edu_ev_1',
          institution: 'University of Texas at Austin',
          qualification: 'M.S.',
          specialization: 'Statistics & Data Science',
          graduationYear: '2019',
          extractionState: 'Extracted'
        }
      ],
      skills: [
        { id: 'sk_ev_1', name: 'Python', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Extracted' },
        { id: 'sk_ev_2', name: 'PyTorch', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Extracted' },
        { id: 'sk_ev_3', name: 'SQL', category: 'Technical', source: 'CV Extracted', verificationStatus: 'Extracted' },
        { id: 'sk_ev_4', name: 'Distributed Training', category: 'Domain', source: 'CV Extracted', verificationStatus: 'Needs Review' }
      ],
      certifications: [],
      rawTextPreview: 'Elena Vasquez\nSenior Data Scientist\nAustin, TX • elena.v@example.com\n\nExperience: Senior Data Scientist at DataCore Analytics...',
      extractionConfidence: 'Medium'
    }
  }
];

class CandidatesService {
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

  private loadCandidates(): Candidate[] {
    if (this.memoryCleared) return [];
    try {
      const stored = localStorage.getItem(CANDIDATES_STORAGE_KEY);
      if (!stored) {
        this.saveCandidates(initialSeedCandidates);
        this.syncPositionCounts(initialSeedCandidates);
        return initialSeedCandidates;
      }
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        this.saveCandidates(initialSeedCandidates);
        this.syncPositionCounts(initialSeedCandidates);
        return initialSeedCandidates;
      }
      return parsed;
    } catch (e) {
      console.warn('Failed to parse candidates store, falling back to seed data', e);
      return initialSeedCandidates;
    }
  }

  private saveCandidates(candidates: Candidate[]): void {
    if (this.memoryCleared) return;
    try {
      localStorage.setItem(CANDIDATES_STORAGE_KEY, JSON.stringify(candidates));
      this.syncPositionCounts(candidates);
    } catch (e) {
      console.error('Failed to save candidates store', e);
    }
  }

  private syncPositionCounts(candidates: Candidate[]): void {
    try {
      const positions = positionsService.getPositions();
      positions.forEach((pos) => {
        const associated = candidates.filter((c) => c.positionId === pos.id);
        const interviewing = associated.filter(
          (c) => c.applicationStatus === 'Interviewing' || c.applicationStatus === 'Decision Pending'
        ).length;
        if (pos.candidatesCount !== associated.length || pos.interviewingCount !== interviewing) {
          positionsService.updatePosition(pos.id, {
            candidatesCount: associated.length,
            interviewingCount: interviewing
          });
        }
      });
    } catch (e) {
      // ignore sync errors during boot
    }
  }

  public getCandidates(): Candidate[] {
    return this.loadCandidates();
  }

  public getCandidateById(id: string): Candidate | undefined {
    const list = this.getCandidates();
    return list.find((c) => c.id === id);
  }

  public getCandidatesByPositionId(positionId: string): Candidate[] {
    const list = this.getCandidates();
    return list.filter((c) => c.positionId === positionId);
  }

  public createCandidate(
    data: Omit<Candidate, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<Candidate, 'id'>>
  ): Candidate {
    const list = this.getCandidates();
    const now = new Date().toISOString();
    const newId = data.id || `cand_${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 4)}`;

    const position = positionsService.getPositionById(data.positionId);

    const newCandidate: Candidate = {
      ...data,
      id: newId,
      positionTitle: position?.title || data.positionTitle || 'Open Position',
      positionDepartment: position?.department || data.positionDepartment || 'Engineering',
      createdAt: now,
      updatedAt: now,
      name: data.fullName,
      role: data.designation,
      appliedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      experienceYears: data.totalExperience
    };

    const updatedList = [newCandidate, ...list];
    this.saveCandidates(updatedList);

    // Record initial activity
    this.addCandidateActivity({
      candidateId: newId,
      action: 'Candidate Added',
      description: data.cvDocumentId
        ? `Uploaded CV and extracted profile against "${newCandidate.positionTitle}".`
        : `Manually added candidate profile to "${newCandidate.positionTitle}".`,
      actorName: 'Alex Morgan'
    });

    // Generate initial evidence mapping if position exists
    if (position && position.evaluationCriteria.length > 0) {
      const evidences = candidateEvidenceService.generatePreliminaryEvidence(newCandidate, position);
      this.saveCandidateEvidences(newId, evidences);
    }

    return newCandidate;
  }

  public updateCandidate(id: string, updates: Partial<Candidate>): Candidate | undefined {
    const list = this.getCandidates();
    const index = list.findIndex((c) => c.id === id);
    if (index === -1) return undefined;

    const existing = list[index];
    const now = new Date().toISOString();

    const updated: Candidate = {
      ...existing,
      ...updates,
      id: existing.id,
      updatedAt: now,
      name: updates.fullName ?? existing.fullName,
      role: updates.designation ?? existing.designation,
      experienceYears: updates.totalExperience ?? existing.totalExperience
    };

    if (updates.positionId && updates.positionId !== existing.positionId) {
      const newPos = positionsService.getPositionById(updates.positionId);
      if (newPos) {
        updated.positionTitle = newPos.title;
        updated.positionDepartment = newPos.department;
        // Re-generate evidence for new position
        const evidences = candidateEvidenceService.generatePreliminaryEvidence(updated, newPos);
        this.saveCandidateEvidences(id, evidences);
      }
    }

    list[index] = updated;
    this.saveCandidates(list);
    return updated;
  }

  public async deleteCandidate(id: string): Promise<boolean> {
    const list = this.getCandidates();
    const filtered = list.filter((c) => c.id !== id);
    if (filtered.length === list.length) return false;

    this.saveCandidates(filtered);

    // Delete associated IndexedDB CV document if present
    try {
      await documentStorageService.deleteDocumentByCandidateId(id);
    } catch (e) {
      console.warn('Could not clean up IndexedDB document for candidate', id, e);
    }

    return true;
  }

  public updateApplicationStatus(
    id: string,
    status: ApplicationStatus,
    actorName: string = 'Alex Morgan'
  ): Candidate | undefined {
    const candidate = this.getCandidateById(id);
    if (!candidate) return undefined;

    const oldStatus = candidate.applicationStatus;
    const updated = this.updateCandidate(id, { applicationStatus: status });

    if (updated) {
      this.addCandidateActivity({
        candidateId: id,
        action: 'Status Changed',
        description: `Application status transitioned from "${oldStatus}" to "${status}".`,
        actorName
      });
    }

    return updated;
  }

  public updateVerificationStatus(
    id: string,
    status: VerificationStatus,
    actorName: string = 'Alex Morgan'
  ): Candidate | undefined {
    const candidate = this.getCandidateById(id);
    if (!candidate) return undefined;

    const updated = this.updateCandidate(id, { verificationStatus: status });

    if (updated) {
      this.addCandidateActivity({
        candidateId: id,
        action: status === 'Verified' ? 'Portfolio Verified' : 'Verification Updated',
        description: `Recruiter verified and confirmed candidate CV extraction details.`,
        actorName
      });
    }

    return updated;
  }

  public moveCandidatePosition(
    candidateId: string,
    newPositionId: string,
    actorName: string = 'Alex Morgan'
  ): Candidate | undefined {
    const candidate = this.getCandidateById(candidateId);
    if (!candidate) return undefined;

    const oldPosTitle = candidate.positionTitle || 'Previous Role';
    const newPos = positionsService.getPositionById(newPositionId);
    if (!newPos) return undefined;

    const updated = this.updateCandidate(candidateId, {
      positionId: newPositionId,
      positionTitle: newPos.title,
      positionDepartment: newPos.department
    });

    if (updated) {
      this.addCandidateActivity({
        candidateId,
        action: 'Position Reassigned',
        description: `Moved candidate consideration track from "${oldPosTitle}" to "${newPos.title}".`,
        actorName
      });
    }

    return updated;
  }

  // Evidence Mapping Persistence
  public getCandidateEvidences(candidateId: string): CandidateEvidence[] {
    if (this.memoryCleared) return [];
    try {
      const stored = localStorage.getItem(EVIDENCES_STORAGE_KEY);
      if (!stored) {
        const candidate = this.getCandidateById(candidateId);
        if (candidate) {
          const position = positionsService.getPositionById(candidate.positionId);
          if (position) {
            const generated = candidateEvidenceService.generatePreliminaryEvidence(candidate, position);
            this.saveCandidateEvidences(candidateId, generated);
            return generated;
          }
        }
        return [];
      }
      const parsed: Record<string, CandidateEvidence[]> = JSON.parse(stored);
      if (parsed[candidateId]) {
        return parsed[candidateId];
      }
      // Generate if missing
      const candidate = this.getCandidateById(candidateId);
      if (candidate) {
        const position = positionsService.getPositionById(candidate.positionId);
        if (position) {
          const generated = candidateEvidenceService.generatePreliminaryEvidence(candidate, position);
          this.saveCandidateEvidences(candidateId, generated);
          return generated;
        }
      }
      return [];
    } catch {
      return [];
    }
  }

  public saveCandidateEvidences(candidateId: string, evidences: CandidateEvidence[]): void {
    if (this.memoryCleared) return;
    try {
      const stored = localStorage.getItem(EVIDENCES_STORAGE_KEY);
      const parsed: Record<string, CandidateEvidence[]> = stored ? JSON.parse(stored) : {};
      parsed[candidateId] = evidences;
      localStorage.setItem(EVIDENCES_STORAGE_KEY, JSON.stringify(parsed));
    } catch (e) {
      console.error('Failed to save candidate evidences', e);
    }
  }

  public updateSingleEvidence(
    candidateId: string,
    evidenceId: string,
    updates: Partial<CandidateEvidence>
  ): CandidateEvidence | undefined {
    const list = this.getCandidateEvidences(candidateId);
    const index = list.findIndex((e) => e.id === evidenceId || e.criterionId === evidenceId);
    if (index === -1) return undefined;

    const updated = {
      ...list[index],
      ...updates,
      lastUpdated: new Date().toISOString()
    };

    list[index] = updated;
    this.saveCandidateEvidences(candidateId, list);
    return updated;
  }

  // Activity Timeline Persistence
  public getCandidateActivities(candidateId: string): CandidateActivity[] {
    if (this.memoryCleared) return [];
    try {
      const stored = localStorage.getItem(ACTIVITIES_STORAGE_KEY);
      const all: Record<string, CandidateActivity[]> = stored ? JSON.parse(stored) : {};
      const list = all[candidateId] || [];
      if (list.length === 0) {
        const candidate = this.getCandidateById(candidateId);
        if (candidate) {
          return [
            {
              id: `act_${candidate.id}_1`,
              candidateId: candidate.id,
              action: 'Candidate Added',
              description: `Candidate profile initialized for role "${candidate.positionTitle}".`,
              actorName: 'Alex Morgan',
              createdAt: candidate.createdAt
            }
          ];
        }
      }
      return list;
    } catch {
      return [];
    }
  }

  public addCandidateActivity(activity: Omit<CandidateActivity, 'id' | 'createdAt'>): CandidateActivity {
    const now = new Date().toISOString();
    const newAct: CandidateActivity = {
      ...activity,
      id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      createdAt: now
    };

    if (this.memoryCleared) return newAct;

    try {
      const stored = localStorage.getItem(ACTIVITIES_STORAGE_KEY);
      const all: Record<string, CandidateActivity[]> = stored ? JSON.parse(stored) : {};
      const list = all[activity.candidateId] || [];
      all[activity.candidateId] = [newAct, ...list];
      localStorage.setItem(ACTIVITIES_STORAGE_KEY, JSON.stringify(all));
    } catch (e) {
      console.error('Failed to append candidate activity', e);
    }

    return newAct;
  }

  public resetToDefaults(): Candidate[] {
    if (this.memoryCleared) return [];
    this.saveCandidates(initialSeedCandidates);
    return initialSeedCandidates;
  }
}

export const candidatesService = new CandidatesService();
