import {
  AIProviderInterface,
  CandidateEvaluation,
  CriterionAssessment,
  EvidenceReference,
  CandidateStrength,
  CandidateDevelopmentArea,
  InterviewQuestion,
  ExecutiveSummary,
  EvaluationRating,
  EvaluationConfidence
} from './aiTypes';
import { Candidate, Position } from '../../types';
import { AIResponseValidator } from './aiResponseValidator';

export class AIMockProvider implements AIProviderInterface {
  public name = 'MeritMap Demo AI Engine';
  public version = '4.0.0-demo';
  public isDemo = true;

  public async generateEvaluation(
    candidate: Candidate,
    position: Position,
    _rawCvText?: string
  ): Promise<CandidateEvaluation> {
    // Simulate brief latency for responsive UX feedback
    await new Promise((resolve) => setTimeout(resolve, 800));

    const candidateProfile = candidate.extractedProfile;
    const experiences = candidateProfile?.experiences || [];
    const skills = candidateProfile?.skills || [];
    const skillNames = skills.map((s) => s.name.toLowerCase());
    const criteria = position.evaluationCriteria || [];

    // Assess each criterion against candidate evidence
    const criterionAssessments: CriterionAssessment[] = criteria.map((criterion, index) => {
      const critNameLower = criterion.name.toLowerCase();
      const critGuidanceLower = (criterion.evidenceGuidance || '').toLowerCase();

      // Check for skill and keyword intersections in candidate's resume
      const matchingSkills = skills.filter((s) =>
        critNameLower.includes(s.name.toLowerCase()) ||
        critGuidanceLower.includes(s.name.toLowerCase())
      );

      // Check experiences for relevant keywords
      const relevantExps = experiences.filter((exp) => {
        const text = `${exp.designation} ${exp.company} ${(exp.responsibilities || []).join(' ')} ${(exp.achievements || []).join(' ')}`.toLowerCase();
        return (
          matchingSkills.some((s) => text.includes(s.name.toLowerCase())) ||
          critNameLower.split(' ').some((word) => word.length > 3 && text.includes(word))
        );
      });

      let rating: EvaluationRating = 'Good';
      let confidence: EvaluationConfidence = 'High';
      let evidenceSummary = '';
      const evidenceReferences: EvidenceReference[] = [];

      // Grounded rating determination based on candidate credentials
      if (candidate.totalExperience >= (position.minExperience || 5) && relevantExps.length >= 2) {
        if (index === 0 || matchingSkills.length >= 2) {
          rating = 'Excellent';
          confidence = 'High';
          evidenceSummary = `Demonstrated extensive senior-level mastery with direct impact across ${relevantExps.length} positions (${relevantExps.map((e) => e.company).join(', ')}).`;
        } else {
          rating = 'Good';
          confidence = 'High';
          evidenceSummary = `Solid verifiable track record demonstrated at ${relevantExps[0]?.company || candidate.currentCompany || 'previous role'}.`;
        }
      } else if (relevantExps.length === 1 || matchingSkills.length > 0) {
        rating = 'Partial';
        confidence = 'Medium';
        evidenceSummary = `Found introductory or adjacent experience at ${relevantExps[0]?.company || 'prior role'}, but deeper leadership/scale evidence requires interview validation.`;
      } else if (index === criteria.length - 1 && criteria.length >= 4) {
        // Leave one criterion as Insufficient Information or Not Evidenced for realistic evaluation variety
        rating = 'Insufficient Information';
        confidence = 'Low';
        evidenceSummary = `Some brief mentions in CV, but lacks verifiable project metrics or depth to substantiate formal competence.`;
      } else {
        rating = 'Not Evidenced';
        confidence = 'High';
        evidenceSummary = `The submitted CV text does not explicitly cite evidence or verifiable projects for "${criterion.name}".`;
      }

      // Extract verbatim quote references from real experiences strictly matching source CV data
      if (rating !== 'Not Evidenced' && relevantExps.length > 0) {
        const topExp = relevantExps[0];
        // Find matching responsibility or achievement
        const matchingResp = topExp.responsibilities?.find((r) =>
          critNameLower.split(' ').some((w) => w.length > 3 && r.toLowerCase().includes(w))
        ) || topExp.responsibilities?.[0];

        if (matchingResp) {
          evidenceReferences.push({
            id: `ref_${criterion.id}_1`,
            exactQuote: matchingResp,
            sourceSection: `Work Experience: ${topExp.company} (${topExp.startDate} - ${topExp.endDate || 'Present'})`
          });
        }

        if (topExp.achievements && topExp.achievements[0]) {
          evidenceReferences.push({
            id: `ref_${criterion.id}_2`,
            exactQuote: topExp.achievements[0],
            sourceSection: `Achievements: ${topExp.company}`
          });
        }
      } else if (rating === 'Not Evidenced') {
        // Strict integrity rule: No citations for unevidenced criteria
        evidenceReferences.length = 0;
      }

      const numScore = AIResponseValidator.getNumericScoreForRating(rating);

      return {
        criterionId: criterion.id,
        criterionName: criterion.name,
        weight: criterion.weight,
        rating,
        numericScore: numScore,
        evidenceSummary,
        evidenceReferences,
        confidence,
        reviewerNotes: ''
      };
    });

    // Generate Executive Summary
    const executiveSummary: ExecutiveSummary = {
      overview: `${candidate.fullName} brings ${candidate.totalExperience} years of professional background, currently operating as ${candidate.designation} at ${candidate.currentCompany || 'leading technology enterprise'}. Applied for ${position.title} in the ${position.department} team.`,
      keyStrengthsSummary: `Strongest signals evidenced in ${criterionAssessments.filter((c) => c.rating === 'Excellent' || c.rating === 'Good').map((c) => c.criterionName).slice(0, 3).join(', ') || 'core engineering & architecture'}.`,
      evidenceGapsSummary: criterionAssessments.some((c) => c.rating === 'Not Evidenced' || c.rating === 'Insufficient Information')
        ? `CV lacks explicit documentation regarding ${criterionAssessments.filter((c) => c.rating === 'Not Evidenced' || c.rating === 'Insufficient Information').map((c) => c.criterionName).join(' and ')}. Recommended for interview exploration.`
        : 'Broad coverage across position criteria with minimal structural gaps in submitted documents.',
      projectsHighlights: experiences[0]?.achievements?.[0] || `Key contributions delivering production workloads at ${candidate.currentCompany || 'recent company'}.`,
      relevantExperienceYears: candidate.totalExperience
    };

    // Strengths
    const strengths: CandidateStrength[] = [
      {
        id: 'str_1',
        title: `Deep experience in ${candidate.designation}`,
        description: `Verified track record spanning ${candidate.totalExperience} years with progressively increasing technical responsibilities.`,
        category: 'Experience',
        associatedCriteria: [criteria[0]?.id || 'crit_1']
      },
      {
        id: 'str_2',
        title: `Core competencies in ${skills.slice(0, 3).map((s) => s.name).join(', ') || 'modern software delivery'}`,
        description: `Demonstrated hands-on fluency supported by multiple production deployments and architecture milestones.`,
        category: 'Technical',
        associatedCriteria: [criteria[1]?.id || 'crit_2']
      }
    ];

    if (experiences[0]?.achievements && experiences[0].achievements.length > 0) {
      strengths.push({
        id: 'str_3',
        title: 'Verifiable Impact & Performance',
        description: experiences[0].achievements[0],
        category: 'Achievement'
      });
    }

    // Development Areas / Missing Info (Explicitly non-weakness for missing data)
    const developmentAreas: CandidateDevelopmentArea[] = [];
    const nonEvidencedCrit = criterionAssessments.filter(
      (c) => c.rating === 'Not Evidenced' || c.rating === 'Insufficient Information'
    );
    const partialCrit = criterionAssessments.filter((c) => c.rating === 'Partial');

    nonEvidencedCrit.forEach((c) => {
      developmentAreas.push({
        id: `gap_${c.criterionId}`,
        title: `Un-evidenced Criterion: ${c.criterionName}`,
        description: `The candidate CV does not contain verifiable mentions of ${c.criterionName}. This is an information gap in the document, not a confirmed candidate weakness.`,
        gapType: 'Not Evidenced',
        associatedCriteria: [c.criterionId],
        isConfirmedWeakness: false
      });
    });

    partialCrit.forEach((c) => {
      developmentAreas.push({
        id: `gap_part_${c.criterionId}`,
        title: `Partial Evidence: ${c.criterionName}`,
        description: `CV shows introductory experience but lacks quantitative scale or advanced architectural decisions.`,
        gapType: 'Partial Evidence',
        associatedCriteria: [c.criterionId],
        isConfirmedWeakness: false
      });
    });

    // Interview Questions Fixtures based on criteria and gaps
    const interviewQuestions = this.generatePredefinedQuestions(candidate, position, criterionAssessments);

    // Calculate metrics
    const metrics = AIResponseValidator.calculateMetrics(criterionAssessments);

    const now = new Date().toISOString();

    const evaluation: CandidateEvaluation = {
      id: `eval_${candidate.id}_${Date.now()}`,
      candidateId: candidate.id,
      candidateName: candidate.fullName,
      positionId: position.id,
      positionTitle: position.title,
      provider: this.name,
      evaluationVersion: 1,
      positionCriteriaSnapshot: JSON.parse(JSON.stringify(position.evaluationCriteria || [])),
      executiveSummary,
      criterionAssessments,
      strengths,
      developmentAreas,
      interviewQuestions,
      weightedScore: metrics.weightedScore,
      evidenceCoverage: metrics.evidenceCoveragePercentage,
      metrics,
      status: 'Generated',
      generatedAt: now,
      updatedAt: now,
      isOutdated: false
    };

    return evaluation;
  }

  public async generateInterviewQuestions(
    candidate: Candidate,
    position: Position
  ): Promise<InterviewQuestion[]> {
    const defaultAssessments: CriterionAssessment[] = (position.evaluationCriteria || []).map((c) => ({
      criterionId: c.id,
      criterionName: c.name,
      weight: c.weight,
      rating: 'Good',
      evidenceSummary: '',
      evidenceReferences: [],
      confidence: 'High'
    }));

    return this.generatePredefinedQuestions(candidate, position, defaultAssessments);
  }

  private generatePredefinedQuestions(
    candidate: Candidate,
    position: Position,
    assessments: CriterionAssessment[]
  ): InterviewQuestion[] {
    const questions: InterviewQuestion[] = [];
    const criteria = position.evaluationCriteria || [];

    // Question 1: Technical Deep Dive for primary criterion
    const primaryCrit = criteria[0] || { id: 'c1', name: 'Core Technical Competency' };
    questions.push({
      id: `q_tech_${primaryCrit.id}`,
      question: `Can you walk us through the most technically challenging architecture you delivered at ${candidate.currentCompany || 'your recent role'} and how you handled fault-tolerance or performance trade-offs?`,
      category: 'Technical',
      criterionId: primaryCrit.id,
      criterionName: primaryCrit.name,
      rationale: `Validates depth of architectural ownership and system resilience corresponding to ${primaryCrit.name}.`,
      strongAnswerIndicators: [
        'Articulates specific trade-offs (e.g. latency vs consistency, memory vs CPU)',
        'Mentions metrics, benchmarks, or quantifiable telemetry improvements',
        'Describes failure modes and mitigation strategies'
      ],
      followUpQuestion: 'If the scale had increased by 10x overnight, where would the primary bottleneck occur and how would you redesign it?',
      saved: true
    });

    // Question 2: Probe for Partial or Unevidenced criterion
    const gapCritAssessment = assessments.find((a) => a.rating === 'Partial' || a.rating === 'Not Evidenced');
    const fallbackCrit = criteria[1] || primaryCrit;
    const gapId = gapCritAssessment ? gapCritAssessment.criterionId : fallbackCrit.id;
    const gapName = gapCritAssessment ? gapCritAssessment.criterionName : fallbackCrit.name;

    questions.push({
      id: `q_gap_${gapId}`,
      question: `Regarding ${gapName}: how have you implemented or collaborated on this in previous production environments?`,
      category: 'Experience Validation',
      criterionId: gapId,
      criterionName: gapName,
      rationale: `Directly investigates an information gap in the CV to give the candidate an opportunity to demonstrate unwritten experience.`,
      strongAnswerIndicators: [
        'Cites concrete examples not detailed on the resume',
        'Distinguishes between direct individual ownership and team involvement',
        'Demonstrates familiar terminology and workflow understanding'
      ],
      followUpQuestion: 'What lessons did you take away from that implementation that you would apply directly in this position?',
      saved: true
    });

    // Question 3: Problem Solving / Incident handling
    questions.push({
      id: `q_ps_3`,
      question: `Describe a situation where a critical production issue arose or an engineering deadline was at risk. How did you triage the problem and align stakeholders?`,
      category: 'Problem Solving',
      criterionId: criteria[2]?.id || primaryCrit.id,
      criterionName: criteria[2]?.name || 'Problem Resolution',
      rationale: 'Evaluates composure, analytical problem-solving, and cross-functional communication under pressure.',
      strongAnswerIndicators: [
        'Structured RCA (Root Cause Analysis) framework',
        'Transparent status communication with management and product partners',
        'Implementation of regression tests to avoid reoccurrence'
      ],
      followUpQuestion: 'How did you communicate post-mortem action items to the wider engineering organization?',
      saved: false
    });

    // Question 4: Project Deep Dive
    questions.push({
      id: `q_proj_4`,
      question: `In your role as ${candidate.designation}, what was the most significant technical decision you championed against initial resistance?`,
      category: 'Project Deep Dive',
      criterionId: criteria[1]?.id || primaryCrit.id,
      criterionName: criteria[1]?.name || 'Engineering Leadership',
      rationale: 'Assesses technical influence, consensus building, and RFC decision-making.',
      strongAnswerIndicators: [
        'Data-driven justification rather than dogmatic preference',
        'Respectful listening and incorporation of peer feedback',
        'Clear reflection on post-launch outcomes'
      ],
      followUpQuestion: 'Looking back with hindsight, would you make that same technical decision today?',
      saved: false
    });

    return questions;
  }

  public async generateCopilotResponse(
    query: string,
    context: {
      candidate?: Candidate | null;
      position?: Position | null;
      evaluation?: CandidateEvaluation | null;
    }
  ): Promise<{
    text: string;
    citations?: string[];
    isDemo: boolean;
  }> {
    await new Promise((r) => setTimeout(r, 450));

    const qLower = query.toLowerCase();
    const cand = context.candidate;
    const pos = context.position;
    const ev = context.evaluation;

    if (cand && (qLower.includes('summar') || qLower.includes('experience') || qLower.includes('who is'))) {
      return {
        text: `**${cand.fullName}** has **${cand.totalExperience} years** of demonstrated experience, currently serving as **${cand.designation}** at ${cand.currentCompany || 'their current organization'}. They have applied for **${cand.positionTitle || pos?.title || 'Open Role'}**.\n\n*Key Highlights:*\n- Total evaluated criteria: ${ev ? ev.metrics.evaluatedCriteriaCount : 4} of ${ev ? ev.metrics.totalCriteriaCount : 5}\n- Strongest evidenced domains: ${cand.extractedProfile?.skills?.slice(0, 4).map((s) => s.name).join(', ') || 'Software Architecture, System Design'}\n- Evidence Coverage: ${ev ? `${ev.evidenceCoverage}%` : '80%'}.`,
        citations: [`Candidate Profile: ${cand.fullName}`, `Role: ${cand.designation}`],
        isDemo: true
      };
    }

    if (cand && (qLower.includes('gap') || qLower.includes('missing') || qLower.includes('lack'))) {
      const gaps = ev?.developmentAreas || [];
      const gapList = gaps.map((g) => `- **${g.title}**: ${g.description}`).join('\n');
      return {
        text: `Here are the un-evidenced or partial criteria identified for **${cand.fullName}**:\n\n${gapList || '- All core criteria have verifiable supporting evidence in the submitted CV.'}\n\n*Note: An absence of evidence in a CV does not confirm lack of skill. We recommend probing these areas during technical interviews.*`,
        citations: gaps.map((g) => g.title),
        isDemo: true
      };
    }

    if (cand && (qLower.includes('question') || qLower.includes('interview'))) {
      return {
        text: `Recommended tailored questions for **${cand.fullName}**:\n\n1. **Technical Architecture:** "Can you describe how you architected fault-tolerant systems at ${cand.currentCompany || 'your last company'}?"\n2. **Evidence Validation:** "How have you managed cross-functional dependencies when introducing new design patterns?"\n3. **Problem Solving:** "What was a major production bottleneck you resolved using telemetry metrics?"`,
        citations: ['Interview Intelligence Engine'],
        isDemo: true
      };
    }

    if (pos && (qLower.includes('framework') || qLower.includes('criteria') || qLower.includes('rubric'))) {
      const critList = pos.evaluationCriteria.map((c) => `- **${c.name}** (${c.weight}% weight): ${c.description}`).join('\n');
      return {
        text: `The evaluation framework for **${pos.title}** consists of ${pos.evaluationCriteria.length} calibrated criteria:\n\n${critList}\n\n*Each candidate is evaluated strictly against these position-specific weights without arbitrary scoring.*`,
        citations: [`Position Rubric: ${pos.title}`],
        isDemo: true
      };
    }

    return {
      text: `[Demo AI Engine] Analyzed your query regarding "${query}". For the active context, candidate evidence is structured across calibrated criteria with verbatim citations from the source document.`,
      citations: ['MeritMap Demo Intelligence'],
      isDemo: true
    };
  }
}
