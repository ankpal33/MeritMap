import {
  CandidateProfileSubmission,
  CandidateQuestion,
  CandidateQuestionResponse,
  CandidateExperienceSubmission,
  CandidateProjectSubmission,
  CandidateSkillSubmission,
  CandidateEducationSubmission,
  CandidateFieldProvenance,
  CandidateInvitation,
  Position,
  Candidate
} from '../../types';
import { cvParserService } from '../cvParserService';
import { candidateInvitationService } from './candidateInvitationService';
import { positionsService } from '../positionsService';
import { candidatesService } from '../candidatesService';
import { registerHiringStateResetter } from '../hiringStateRegistry';

const SUBMISSIONS_STORAGE_KEY = 'meritmap_portal_submissions_v5';

// Pre-seeded submission for David Kim so recruiter submission tab has rich initial data
const SEED_SUBMISSIONS: CandidateProfileSubmission[] = [
  {
    id: 'sub_david_kim_01',
    invitationId: 'inv_david_kim_01',
    candidateId: 'cand_david_kim',
    positionId: 'pos_04',
    positionTitle: 'Senior Frontend Platform Architect',
    onboardingMethod: 'cv_upload',
    personalDetails: {
      fullName: 'David Kim',
      email: 'david.kim@example.com',
      phone: '+1 (415) 555-0192',
      location: 'San Francisco, CA',
      currentDesignation: 'Senior Frontend Platform Architect',
      totalExperience: 7,
      professionalSummary: 'Frontend architect with 7+ years scaling modular TypeScript/React applications, design systems, and Web Vitals performance optimization.',
      linkedInUrl: 'https://linkedin.com/in/davidkim-architect',
      portfolioUrl: 'https://github.com/davidkim-dev'
    },
    provenanceMap: {
      fullName: { fieldKey: 'fullName', source: 'cv_extracted', currentValue: 'David Kim', lastUpdated: '2025-05-04T09:15:00Z', reviewStatus: 'Pending' },
      email: { fieldKey: 'email', source: 'cv_extracted', currentValue: 'david.kim@example.com', lastUpdated: '2025-05-04T09:15:00Z', reviewStatus: 'Pending' },
      phone: { fieldKey: 'phone', source: 'candidate_edited', originalExtractedValue: '415-555-0192', currentValue: '+1 (415) 555-0192', lastUpdated: '2025-05-04T09:15:00Z', reviewStatus: 'Pending' },
      professionalSummary: { fieldKey: 'professionalSummary', source: 'candidate_edited', originalExtractedValue: 'Frontend dev with 7 years exp.', currentValue: 'Frontend architect with 7+ years scaling modular TypeScript/React applications, design systems, and Web Vitals performance optimization.', lastUpdated: '2025-05-04T09:15:00Z', reviewStatus: 'Pending' }
    },
    experiences: [
      {
        id: 'sub_exp_1',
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
        technologies: ['React 19', 'TypeScript', 'Web Vitals', 'Micro-frontends', 'Webpack 5'],
        provenance: 'candidate_edited',
        reviewStatus: 'Pending'
      },
      {
        id: 'sub_exp_2',
        company: 'CloudCanvas Inc.',
        designation: 'Senior UI Engineer',
        startDate: '2018',
        endDate: '2021',
        isCurrent: false,
        location: 'San Francisco, CA',
        responsibilities: [
          'Led migration of monolithic AngularJS codebase to modern React SPA with zero business interruption.',
          'Built high-performance canvas graphics tool supporting 50,000+ daily active enterprise users.'
        ],
        technologies: ['React', 'Redux', 'Canvas API', 'TypeScript'],
        provenance: 'cv_extracted',
        reviewStatus: 'Pending'
      }
    ],
    projects: [
      {
        id: 'sub_proj_1',
        name: 'Enterprise Design Primitive Engine',
        role: 'Lead Architect & Maintainer',
        description: 'Multi-tenant design system primitives supporting 14 internal product teams with automated visual regression tests and dark-mode tokens.',
        technologies: ['React 19', 'TypeScript', 'Storybook', 'Figma Tokens'],
        individualContribution: 'Sole author of state primitives, accessibility keyboard hooks, and token distribution CLI.',
        outcomes: 'Adopted by 100% of engineering squads; reduced UI pull request cycle time by 35%.',
        projectUrl: 'https://github.com/davidkim-dev/design-primitives',
        provenance: 'candidate_provided',
        reviewStatus: 'Pending'
      }
    ],
    skills: [
      { id: 'sub_sk_1', name: 'React 19', category: 'Technical', yearsOfExperience: 6, contextWhereUsed: 'Primary frontend library across WebFoundry & CloudCanvas', isSelfReported: true, provenance: 'cv_extracted', reviewStatus: 'Pending' },
      { id: 'sub_sk_2', name: 'TypeScript', category: 'Technical', yearsOfExperience: 7, contextWhereUsed: 'Used for strict typing across monorepo and API schemas', isSelfReported: true, provenance: 'cv_extracted', reviewStatus: 'Pending' },
      { id: 'sub_sk_3', name: 'Core Web Vitals', category: 'Technical', yearsOfExperience: 4, contextWhereUsed: 'Optimized LCP, INP, and CLS on high-traffic B2B marketing & app flows', isSelfReported: true, provenance: 'candidate_provided', reviewStatus: 'Pending' },
      { id: 'sub_sk_4', name: 'Design Systems Architecture', category: 'Technical', yearsOfExperience: 5, contextWhereUsed: 'Architected headless component library with WAI-ARIA compliance', isSelfReported: true, provenance: 'candidate_provided', reviewStatus: 'Pending' }
    ],
    education: [
      { id: 'sub_edu_1', institution: 'University of California, Berkeley', qualification: 'B.S.', specialization: 'Computer Science', graduationYear: '2018', provenance: 'cv_extracted', reviewStatus: 'Pending' }
    ],
    certifications: ['AWS Certified Solutions Architect - Associate (2023)'],
    questionResponses: [
      {
        questionId: 'q_crit_01',
        questionText: 'Can you describe a high-traffic web application where you optimized Core Web Vitals (LCP, INP, CLS)? What specific optimizations were applied and what was the measured outcome?',
        criterionId: 'pos4_crit1',
        criterionName: 'Frontend Architecture & State Optimization',
        answer: 'At WebFoundry, our dashboard experienced an initial LCP of 3.8s. I implemented code-splitting on route boundaries, replaced heavy lodash bundles with tree-shakeable native utilities, and deferred non-critical analytics scripts. As a result, LCP dropped to 1.4s (63% improvement) and INP remained under 65ms.',
        submittedAt: '2025-05-04T09:15:00Z'
      },
      {
        questionId: 'q_crit_02',
        questionText: 'How do you design extensible React component primitives to be consumed across diverse engineering squads without causing breaking changes?',
        criterionId: 'pos4_crit2',
        criterionName: 'Enterprise Design System Leadership',
        answer: 'I favor compound component patterns and slot-based composition over massive prop configurations. We enforce strict semantic versioning (SemVer) with automated RFC depreciation notices 2 minor releases ahead of breaking changes.',
        submittedAt: '2025-05-04T09:15:00Z'
      }
    ],
    status: 'Submitted',
    submittedAt: '2025-05-04T09:15:00Z',
    createdAt: '2025-05-03T14:20:00Z',
    updatedAt: '2025-05-04T09:15:00Z',
    cvDiscarded: true,
    cvDiscardedAt: '2025-05-03T14:21:00Z'
  }
];

class CandidatePortalService {
  private submissions: Map<string, CandidateProfileSubmission> = new Map();
  /** Phase 0: once memory is cleared, persistence is suspended so stored data is never overwritten. */
  private memoryCleared = false;

  constructor() {
    this.loadFromStorage();
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Drops in-memory state only. Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.submissions.clear();
    this.memoryCleared = true;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
      if (stored) {
        const parsed: CandidateProfileSubmission[] = JSON.parse(stored);
        parsed.forEach((sub) => this.submissions.set(sub.invitationId, sub));
      } else {
        SEED_SUBMISSIONS.forEach((sub) => this.submissions.set(sub.invitationId, sub));
        this.saveToStorage();
      }
    } catch (e) {
      console.error('Failed to load portal submissions:', e);
      SEED_SUBMISSIONS.forEach((sub) => this.submissions.set(sub.invitationId, sub));
    }
  }

  private saveToStorage(): void {
    if (this.memoryCleared) return;
    try {
      const array = Array.from(this.submissions.values());
      localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(array));
    } catch (e) {
      console.error('Failed to save portal submissions:', e);
    }
  }

  /**
   * Generates position-specific candidate questions dynamically based on position evaluation criteria.
   */
  public generatePositionQuestions(position: Position): CandidateQuestion[] {
    const criteria = position.evaluationCriteria || [];

    if (criteria.length === 0) {
      return [
        {
          id: `q_default_1`,
          positionId: position.id,
          questionText: `What is the most technically complex achievement you delivered in your recent role, and what specific impact did it create?`,
          rationale: 'Assesses depth of individual ownership and measurable business impact.',
          answerType: 'long_text',
          isRequired: true
        },
        {
          id: `q_default_2`,
          positionId: position.id,
          questionText: `What motivated you to apply for the ${position.title} role at our organization?`,
          rationale: 'Evaluates role alignment and motivation.',
          answerType: 'long_text',
          isRequired: false
        }
      ];
    }

    return criteria.map((crit, idx) => {
      let prompt = `Regarding ${crit.name}: Can you describe a project where you demonstrated this competency? What was the context, the approach you took, and the outcome?`;
      if (crit.evidenceGuidance) {
        prompt = `Regarding ${crit.name}: ${crit.evidenceGuidance} Please share a concrete example from your past work.`;
      }

      return {
        id: `q_crit_${crit.id || idx}`,
        positionId: position.id,
        criterionId: crit.id,
        criterionName: crit.name,
        questionText: prompt,
        rationale: `Directly aligns with the ${crit.weight}% weighted evaluation criterion for ${crit.name}.`,
        answerType: 'long_text',
        isRequired: crit.mandatory || idx === 0
      };
    });
  }

  /**
   * Processes uploaded CV in-memory, parses structured profile, and immediately discards the temporary file binary.
   */
  public async processTemporaryCV(
    file: File,
    invitation: CandidateInvitation
  ): Promise<{
    extractedProfile: any;
    rawText: string;
    cvDiscarded: boolean;
    discardedAt: string;
  }> {
    // 1. In-memory client-side text extraction (PDF / DOCX / TXT)
    const { text, errors } = await cvParserService.extractTextFromFile(file);
    if (!text && errors.length > 0) {
      throw new Error(`Extraction failed: ${errors.join(', ')}`);
    }

    // 2. Structured profile heuristics extraction
    const { parsedProfile } = cvParserService.parseStructuredProfile(text, file.name);

    // 3. MANDATORY PRIVACY SAFEGUARD:
    // Explicitly do NOT store file bytes/Blob.
    // The File reference remains purely local to this function scope and is garbage collected.
    const discardedAt = new Date().toISOString();

    return {
      extractedProfile: parsedProfile.profile,
      rawText: text,
      cvDiscarded: true,
      discardedAt
    };
  }

  /**
   * Retrieves or initializes a submission draft for an invitation.
   */
  public getOrCreateSubmission(
    invitation: CandidateInvitation,
    position: Position,
    candidate?: Candidate | null
  ): CandidateProfileSubmission {
    const existing = this.submissions.get(invitation.id);
    if (existing) {
      return existing;
    }

    // Initialize fresh draft from candidate record if available
    const candProfile = candidate?.extractedProfile;
    const now = new Date().toISOString();

    const initialProvenance: Record<string, CandidateFieldProvenance> = {};
    const fullName = candidate?.fullName || invitation.candidateName;
    const email = candidate?.email || invitation.candidateEmail;
    const phone = candidate?.phone || '';
    const location = candidate?.location || '';
    const currentDesignation = candidate?.designation || '';
    const totalExperience = candidate?.totalExperience || 0;
    const summary = candProfile?.summary || candidate?.additionalNotes || '';

    initialProvenance['fullName'] = { fieldKey: 'fullName', source: candidate ? 'cv_extracted' : 'candidate_provided', currentValue: fullName, lastUpdated: now, reviewStatus: 'Pending' };
    initialProvenance['email'] = { fieldKey: 'email', source: candidate ? 'cv_extracted' : 'candidate_provided', currentValue: email, lastUpdated: now, reviewStatus: 'Pending' };
    initialProvenance['phone'] = { fieldKey: 'phone', source: candidate ? 'cv_extracted' : 'candidate_provided', currentValue: phone, lastUpdated: now, reviewStatus: 'Pending' };
    initialProvenance['location'] = { fieldKey: 'location', source: candidate ? 'cv_extracted' : 'candidate_provided', currentValue: location, lastUpdated: now, reviewStatus: 'Pending' };
    initialProvenance['currentDesignation'] = { fieldKey: 'currentDesignation', source: candidate ? 'cv_extracted' : 'candidate_provided', currentValue: currentDesignation, lastUpdated: now, reviewStatus: 'Pending' };
    initialProvenance['totalExperience'] = { fieldKey: 'totalExperience', source: candidate ? 'cv_extracted' : 'candidate_provided', currentValue: totalExperience, lastUpdated: now, reviewStatus: 'Pending' };
    initialProvenance['professionalSummary'] = { fieldKey: 'professionalSummary', source: candidate ? 'cv_extracted' : 'candidate_provided', currentValue: summary, lastUpdated: now, reviewStatus: 'Pending' };

    const experiences: CandidateExperienceSubmission[] = (candProfile?.experiences || []).map((exp, idx) => ({
      id: exp.id || `exp_sub_${idx}`,
      company: exp.company,
      designation: exp.designation,
      startDate: exp.startDate,
      endDate: exp.endDate,
      isCurrent: exp.isCurrent || false,
      location: exp.location,
      responsibilities: exp.responsibilities || [],
      achievements: exp.achievements || [],
      technologies: [],
      provenance: 'cv_extracted',
      reviewStatus: 'Pending'
    }));

    const skills: CandidateSkillSubmission[] = (candProfile?.skills || []).map((sk, idx) => ({
      id: sk.id || `sk_sub_${idx}`,
      name: sk.name,
      category: sk.category || 'Technical',
      yearsOfExperience: undefined,
      contextWhereUsed: '',
      isSelfReported: true,
      provenance: 'cv_extracted',
      reviewStatus: 'Pending'
    }));

    const education: CandidateEducationSubmission[] = (candProfile?.education || []).map((edu, idx) => ({
      id: edu.id || `edu_sub_${idx}`,
      institution: edu.institution,
      qualification: edu.qualification,
      specialization: edu.specialization,
      graduationYear: edu.graduationYear,
      provenance: 'cv_extracted',
      reviewStatus: 'Pending'
    }));

    const newSub: CandidateProfileSubmission = {
      id: `sub_${invitation.id}_${Date.now()}`,
      invitationId: invitation.id,
      candidateId: invitation.candidateId,
      positionId: position.id,
      positionTitle: position.title,
      onboardingMethod: 'manual_entry',
      personalDetails: {
        fullName,
        email,
        phone,
        location,
        currentDesignation,
        totalExperience,
        professionalSummary: summary,
        linkedInUrl: candidate?.linkedInUrl || '',
        portfolioUrl: candidate?.portfolioUrl || ''
      },
      provenanceMap: initialProvenance,
      experiences,
      projects: [],
      skills,
      education,
      certifications: candProfile?.certifications || [],
      questionResponses: [],
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
      cvDiscarded: true,
      cvDiscardedAt: now
    };

    this.submissions.set(invitation.id, newSub);
    this.saveToStorage();
    return newSub;
  }

  public saveDraft(submission: CandidateProfileSubmission): void {
    submission.updatedAt = new Date().toISOString();
    this.submissions.set(submission.invitationId, submission);
    this.saveToStorage();

    candidateInvitationService.updateStatus(submission.invitationId, 'In Progress');
  }

  public submitProfile(submission: CandidateProfileSubmission): CandidateProfileSubmission {
    const now = new Date().toISOString();
    const finalSub: CandidateProfileSubmission = {
      ...submission,
      status: 'Submitted',
      submittedAt: now,
      updatedAt: now
    };

    this.submissions.set(submission.invitationId, finalSub);
    this.saveToStorage();

    // Update invitation status
    candidateInvitationService.updateStatus(submission.invitationId, 'Submitted', now);

    // Update candidate application status to CV Review or Shortlisted
    const cand = candidatesService.getCandidateById(submission.candidateId);
    if (cand) {
      candidatesService.addCandidateActivity({
        candidateId: cand.id,
        action: 'Candidate Profile Submitted',
        description: `Candidate submitted self-service portfolio (${submission.onboardingMethod === 'cv_upload' ? 'CV Upload' : 'Manual Entry'}).`,
        actorName: cand.fullName
      });
    }

    return finalSub;
  }

  public getSubmissionByInvitationId(invitationId: string): CandidateProfileSubmission | null {
    return this.submissions.get(invitationId) || null;
  }

  public getSubmissionById(id: string): CandidateProfileSubmission | null {
    const subs = Array.from(this.submissions.values());
    return subs.find((s) => s.id === id || s.invitationId === id) || null;
  }

  public getSubmissionByCandidateId(candidateId: string): CandidateProfileSubmission | null {
    const subs = Array.from(this.submissions.values());
    return subs.find((s) => s.candidateId === candidateId) || null;
  }
}

export const candidatePortalService = new CandidatePortalService();
