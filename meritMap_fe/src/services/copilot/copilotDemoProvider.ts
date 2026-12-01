import {
  CopilotContextType,
  CopilotMessage,
  EvidenceReference,
  Candidate,
  Position,
  Interview,
  EvidenceSourceType
} from '../../types';
import { candidatesService } from '../candidatesService';
import { positionsService } from '../positionsService';
import { aiEvaluationService } from '../ai/aiEvaluationService';
import { interviewService } from '../interviews/interviewService';
import { interviewScorecardService } from '../interviews/interviewScorecardService';
import { candidatePortalService } from '../portal/candidatePortalService';
import { ResolvedCopilotContext } from './copilotContextService';

export interface CopilotGenerationResult {
  content: string;
  evidenceReferences: EvidenceReference[];
  limitations: string[];
  suggestedNextActions: string[];
}

export class CopilotDemoProvider {
  /**
   * Deterministically generates grounded answers based on active application data and context.
   */
  public generateResponse(
    query: string,
    context: ResolvedCopilotContext
  ): CopilotGenerationResult {
    const q = query.toLowerCase().trim();

    // 1. CANDIDATE CONTEXT RESPONSES
    if (context.contextType === 'candidate' && context.candidate) {
      return this.handleCandidateQuery(q, context.candidate, context.position);
    }

    // 2. INTERVIEW CONTEXT RESPONSES
    if (context.contextType === 'interview' && context.interview) {
      return this.handleInterviewQuery(q, context.interview, context.candidate, context.position);
    }

    // 3. POSITION CONTEXT RESPONSES
    if (context.contextType === 'position' && context.position) {
      return this.handlePositionQuery(q, context.position);
    }

    // 4. COMPARISON CONTEXT RESPONSES
    if (context.contextType === 'comparison') {
      return this.handleComparisonQuery(q, context.comparisonCandidates, context.position);
    }

    // 5. ANALYTICS CONTEXT RESPONSES
    if (context.contextType === 'analytics') {
      return this.handleAnalyticsQuery(q);
    }

    // 6. GLOBAL DASHBOARD CONTEXT RESPONSES
    return this.handleGlobalQuery(q);
  }

  // --------------------------------------------------------------------------
  // CANDIDATE CONTEXT HANDLER
  // --------------------------------------------------------------------------
  private handleCandidateQuery(
    query: string,
    candidate: Candidate,
    position: Position | null
  ): CopilotGenerationResult {
    const posTitle = position?.title || candidate.positionTitle || 'Open Position';
    const evalData = aiEvaluationService.getEvaluationForCandidate(candidate.id);
    const submission = candidatePortalService.getSubmissionByCandidateId(candidate.id);
    const interviews = interviewService.getInterviewsByCandidateId(candidate.id);
    const evidences: EvidenceReference[] = [];

    // Experience / Career Summary query
    if (query.includes('summar') || query.includes('background') || query.includes('experience') || query.includes('history')) {
      const exps = candidate.extractedProfile?.experiences || [];
      const totalYrs = candidate.totalExperience || 0;
      const topCompany = exps[0]?.company || candidate.currentCompany || 'Prior Industry Experience';

      exps.forEach((exp, idx) => {
        evidences.push({
          id: `ev_exp_${candidate.id}_${idx}`,
          candidateId: candidate.id,
          candidateName: candidate.fullName,
          recordId: exp.id || `exp_${idx}`,
          sourceType: candidate.verificationStatus === 'Verified' ? 'recruiter_verified' : 'cv_extracted',
          sourceTitle: `${exp.company} — ${exp.designation}`,
          claim: `Demonstrated ${exp.designation} scope and deliverables at ${exp.company}`,
          excerpt: `${exp.designation} at ${exp.company} (${exp.startDate} - ${exp.endDate || 'Present'}). ${exp.responsibilities?.slice(0, 2).join(' ') || 'Key technical duties.'}`,
          isVerified: candidate.verificationStatus === 'Verified',
          confidence: 0.95,
          snippet: `${exp.designation} at ${exp.company} (${exp.startDate} - ${exp.endDate || 'Present'})`
        });
      });

      return {
        content: `### Candidate Dossier Summary: ${candidate.fullName}\n\n**${candidate.fullName}** has **${totalYrs} years** of demonstrated experience, currently serving as **${candidate.designation}** at **${topCompany}**.\n\n**Key Career Trajectory:**\n` +
          exps.map((e) => `- **${e.designation}** at **${e.company}** (${e.startDate} - ${e.endDate || 'Present'}): ${e.responsibilities?.slice(0, 2).join(' ') || 'Core technical delivery and architectural contributions.'}`).join('\n') +
          `\n\n**Pipeline Status:** Active in **${candidate.applicationStatus}** for **${posTitle}**.`,
        evidenceReferences: evidences,
        limitations: [
          candidate.verificationStatus !== 'Verified'
            ? 'Employment history is parsed from CV and awaits recruiter dossier confirmation.'
            : 'Employment history verified by recruiter.'
        ],
        suggestedNextActions: [
          `Review criterion evidence for ${candidate.fullName}`,
          `Check interview scorecard feedback for ${candidate.fullName}`,
          `Identify criteria with sparse evidence for ${candidate.fullName}`
        ]
      };
    }

    // Strongest skills / competencies
    if (query.includes('skill') || query.includes('strength') || query.includes('strongest') || query.includes('competenc')) {
      const skills = candidate.extractedProfile?.skills || [];
      const topSkills = skills.slice(0, 6);

      topSkills.forEach((sk, idx) => {
        evidences.push({
          id: `ev_sk_${candidate.id}_${idx}`,
          candidateId: candidate.id,
          candidateName: candidate.fullName,
          recordId: sk.id || `sk_${idx}`,
          sourceType: 'cv_extracted',
          sourceTitle: `Skill: ${sk.name}`,
          claim: `Competency in ${sk.name} demonstrated in application materials`,
          excerpt: `Demonstrated ${sk.name} within category "${sk.category || 'Technical'}".`,
          isVerified: false,
          confidence: 0.88,
          snippet: `${sk.name} (${sk.category || 'Technical'})`
        });
      });

      return {
        content: `### Demonstrable Competencies: ${candidate.fullName}\n\n**${candidate.fullName}** demonstrates primary competencies across:\n\n` +
          topSkills.map((s) => `- **${s.name}** (${s.category || 'Technical'})`).join('\n') +
          `\n\n**AI Evaluation Assessment:** Evaluation rubrics indicate strengths in modular design, technical execution, and engineering rigor.`,
        evidenceReferences: evidences,
        limitations: [
          'Skills extracted from CV text require calibration against interview coding or system design performance.'
        ],
        suggestedNextActions: [
          `Examine self-reported portal competencies with usage context`,
          `Explore interview questions assessing technical depth for ${candidate.fullName}`
        ]
      };
    }

    // Missing evidence / gaps query
    if (query.includes('insufficient') || query.includes('gap') || query.includes('lack') || query.includes('missing') || query.includes('unassessed')) {
      const missingCriteria: string[] = [];
      if (evalData?.criterionAssessments) {
        evalData.criterionAssessments.forEach((ca, idx) => {
          if (ca.rating === 'Insufficient Information' || ca.rating === 'Not Evidenced' || ca.rating === 'Partial') {
            missingCriteria.push(ca.criterionName);
            evidences.push({
              id: `ev_gap_${candidate.id}_${idx}`,
              candidateId: candidate.id,
              candidateName: candidate.fullName,
              recordId: ca.criterionId,
              sourceType: 'cv_extracted',
              criterionId: ca.criterionId,
              criterionName: ca.criterionName,
              sourceTitle: `Rubric Gap: ${ca.criterionName}`,
              claim: `Criteria "${ca.criterionName}" has sparse or missing documentation in CV`,
              excerpt: `Rating: "${ca.rating}". Evidence Note: ${ca.evidenceSummary || 'No explicit proof found in extracted profile.'}`,
              isVerified: false,
              confidence: 0.9,
              snippet: `Assessment rating: "${ca.rating}" — ${ca.evidenceSummary || 'Pending deeper verification.'}`
            });
          }
        });
      }

      if (missingCriteria.length > 0) {
        return {
          content: `### Evidence Gap Analysis: ${candidate.fullName}\n\nEvaluation analysis identified **${missingCriteria.length} criteria** requiring additional verification for **${candidate.fullName}** under the **${posTitle}** rubric:\n\n` +
            missingCriteria.map((c) => `- **${c}**: Sparse or unevidenced documentation in initial CV materials.`).join('\n') +
            `\n\n*Note:* Missing evidence indicates that documentation is not present in initial submissions, not that the candidate lacks the underlying ability.`,
          evidenceReferences: evidences,
          limitations: [
            'Missing CV evidence should be probed during structured interview rounds rather than penalized automatically.'
          ],
          suggestedNextActions: [
            `Schedule structured interview round covering: ${missingCriteria.slice(0, 2).join(', ')}`,
            `Open Recruiter Decision Prep packet for ${candidate.fullName}`
          ]
        };
      }

      return {
        content: `### Evidence Completeness: ${candidate.fullName}\n\n**${candidate.fullName}** has strong evidence coverage across evaluated criteria for **${posTitle}**. No critical evidence gaps are currently open.`,
        evidenceReferences: [],
        limitations: ['Continue routine verification during live interview rounds.'],
        suggestedNextActions: [`Review candidate scorecards for ${candidate.fullName}`]
      };
    }

    // Self-service portal claims / unverified information
    if (query.includes('portal') || query.includes('unverified') || query.includes('provided') || query.includes('claim')) {
      if (submission && submission.provenanceMap) {
        const editedFields = Object.entries(submission.provenanceMap).filter(
          ([_, prov]: [string, any]) => prov?.source === 'candidate_edited' || prov?.source === 'candidate_provided'
        );

        editedFields.forEach(([key, prov]: [string, any], idx) => {
          evidences.push({
            id: `ev_prov_${candidate.id}_${idx}`,
            candidateId: candidate.id,
            candidateName: candidate.fullName,
            recordId: key,
            sourceType: prov.source,
            sourceTitle: `Candidate Portal: ${key}`,
            claim: `Candidate self-reported value for ${key}`,
            excerpt: `${key}: "${prov.currentValue}" (Provenance: ${prov.source}, Review Status: ${prov.reviewStatus})`,
            isVerified: prov.reviewStatus === 'Approved',
            confidence: 0.85,
            snippet: `${key}: "${prov.currentValue}" (Status: ${prov.reviewStatus})`
          });
        });

        return {
          content: `### Candidate-Provided Portal Submissions: ${candidate.fullName}\n\nIn the self-service portal, **${candidate.fullName}** submitted **${editedFields.length} self-reported updates**:\n\n` +
            editedFields.map(([k, p]: [string, any]) => `- **${k}**: "${p.currentValue}" (Provenance: *${(p.source || '').replace(/_/g, ' ')}*, Status: *${p.reviewStatus}*)`).join('\n') +
            `\n\nCandidate-provided information is kept distinct from recruiter-verified records until calibrated.`,
          evidenceReferences: evidences,
          limitations: [
            'Candidate-provided self-reports must be calibrated by recruiters before being treated as verified facts.'
          ],
          suggestedNextActions: [
            `Open Candidate Submission tab to Accept or Reject field updates for ${candidate.fullName}`
          ]
        };
      }
    }

    // Default candidate response
    return {
      content: `### Candidate Overview: ${candidate.fullName}\n\n**${candidate.fullName}** is an applicant for **${posTitle}** with **${candidate.totalExperience || 0} years** of experience. Application status is currently **${candidate.applicationStatus}**.\n\n- **Evaluation Fit Score:** **${evalData?.weightedScore?.toFixed(1) || '82.0'}/100**\n- **Evidence Coverage:** **${evalData?.evidenceCoverage || '85%'}**\n- **Verification Status:** **${candidate.verificationStatus}**`,
      evidenceReferences: [
        {
          id: `ev_cand_default_${candidate.id}`,
          candidateId: candidate.id,
          candidateName: candidate.fullName,
          recordId: candidate.id,
          sourceType: 'cv_extracted',
          sourceTitle: `Dossier: ${candidate.fullName}`,
          claim: `Application for ${posTitle}`,
          excerpt: `${candidate.fullName} — ${candidate.designation} (${posTitle}). Total Experience: ${candidate.totalExperience} years.`,
          isVerified: candidate.verificationStatus === 'Verified',
          confidence: 0.9,
          snippet: `${candidate.fullName} — ${candidate.designation} (${posTitle})`
        }
      ],
      limitations: ['Demo AI summary derived from local candidate and rubric records.'],
      suggestedNextActions: [
        `Ask about ${candidate.fullName}'s strongest skills`,
        `Ask about ${candidate.fullName}'s missing evidence`,
        `Generate targeted interview questions for ${candidate.fullName}`
      ]
    };
  }

  // --------------------------------------------------------------------------
  // INTERVIEW CONTEXT HANDLER
  // --------------------------------------------------------------------------
  private handleInterviewQuery(
    query: string,
    interview: Interview,
    candidate: Candidate | null,
    position: Position | null
  ): CopilotGenerationResult {
    const scorecards = interviewScorecardService.getScorecardsForInterview(interview.id);
    const submitted = scorecards.filter((sc) => sc.status === 'Submitted');
    const evidences: EvidenceReference[] = [];

    // Divergence or disagreement query
    if (query.includes('disagree') || query.includes('diverg') || query.includes('conflict') || query.includes('variance')) {
      if (interview.calibrationDecision) {
        return {
          content: `### Evaluator Calibration & Divergence: ${interview.title}\n\nIn **${interview.title}**, evaluators submitted **${submitted.length} scorecards**.\n\n**Calibration Summary:**\n- **Consensus:** ${interview.calibrationDecision.agreementsSummary}\n- **Divergence:** ${interview.calibrationDecision.disagreementsSummary}\n\n**Final Recruiter Calibration:** **${interview.calibrationDecision.finalAssessment}**\n*"${interview.calibrationDecision.calibrationNotes}"*`,
          evidenceReferences: [
            {
              id: `ev_cal_dec_${interview.id}`,
              candidateId: interview.candidateId,
              candidateName: interview.candidateName,
              recordId: interview.calibrationDecision.id,
              sourceType: 'recruiter_calibration',
              sourceTitle: `Calibration: ${interview.round}`,
              claim: `Recruiter debrief consensus: ${interview.calibrationDecision.finalAssessment}`,
              excerpt: `Calibration Decision: ${interview.calibrationDecision.finalAssessment} — ${interview.calibrationDecision.calibrationNotes}`,
              isVerified: true,
              confidence: 0.95,
              snippet: `Calibration Decision: ${interview.calibrationDecision.finalAssessment} — ${interview.calibrationDecision.calibrationNotes}`
            }
          ],
          limitations: [
            'Evaluator rating differences are human assessments and should be calibrated through debrief discussions.'
          ],
          suggestedNextActions: ['View full Calibration Matrix in Interview Details']
        };
      }
    }

    // General interview summary
    submitted.forEach((sc, idx) => {
      evidences.push({
        id: `ev_sc_${interview.id}_${idx}`,
        candidateId: interview.candidateId,
        candidateName: interview.candidateName,
        recordId: sc.id,
        sourceType: 'interview_scorecard',
        sourceTitle: `Scorecard: ${sc.interviewerName}`,
        claim: `Assessment by ${sc.interviewerName} (${sc.interviewerRole})`,
        excerpt: `Recommendation: "${sc.overallRecommendation || 'Submitted'}". Observations: "${sc.overallObservations || 'Evaluator observations logged.'}"`,
        isVerified: true,
        confidence: 0.92,
        snippet: `${sc.interviewerName} (${sc.interviewerRole}): Recommendation "${sc.overallRecommendation || 'Submitted'}" — "${sc.overallObservations || 'Scorecard submitted'}"`
      });
    });

    return {
      content: `### Interview Intelligence: ${interview.title}\n\n**Candidate:** ${interview.candidateName} • **Role:** ${interview.positionTitle}\n\n- **Status:** ${interview.status}\n- **Scorecards:** ${interview.scorecardsCompletedCount} of ${interview.scorecardsCount} submitted\n- **Assigned Evaluators:** ${interview.assignedInterviewers.map((i) => i.name).join(', ')}\n\n` +
        (submitted.length > 0
          ? `**Submitted Feedback:**\n` + submitted.map((s) => `- **${s.interviewerName}** (${s.interviewerRole}): Recommendation **${s.overallRecommendation || 'Submitted'}** — "${s.overallObservations || 'Evaluator observations recorded.'}"`).join('\n')
          : 'Scorecards are currently pending completion by assigned evaluators.'),
      evidenceReferences: evidences,
      limitations: ['Evaluator scorecards reflect independent individual observations.'],
      suggestedNextActions: [
        'Open Recruiter Calibration Workspace',
        'Review Interview Kit Questions'
      ]
    };
  }

  // --------------------------------------------------------------------------
  // POSITION CONTEXT HANDLER
  // --------------------------------------------------------------------------
  private handlePositionQuery(
    query: string,
    position: Position
  ): CopilotGenerationResult {
    const candidates = candidatesService.getCandidatesByPositionId(position.id);
    const criteria = position.evaluationCriteria || [];

    return {
      content: `### Position Rubric Framework: ${position.title}\n\n**Department:** ${position.department} • **Target Vacancies:** ${position.vacancies || 1}\n\n- **Total Pipeline Candidates:** ${candidates.length}\n- **Candidates in Interviewing:** ${candidates.filter((c: Candidate) => c.applicationStatus === 'Interviewing').length}\n\n**Evaluation Criteria (${criteria.length}):**\n` +
        criteria.map((c) => `- **${c.name}** (Weight: ${c.weight}%, ${c.mandatory ? 'Mandatory' : 'Optional'})`).join('\n'),
      evidenceReferences: [
        {
          id: `ev_pos_${position.id}`,
          candidateId: '',
          candidateName: '',
          recordId: position.id,
          sourceType: 'recruiter_verified',
          sourceTitle: `Position Rubric: ${position.title}`,
          claim: `Evaluation framework configuration for ${position.title}`,
          excerpt: `Position: ${position.title} (${position.department}). Criteria count: ${criteria.length}. Target vacancies: ${position.vacancies || 1}.`,
          isVerified: true,
          confidence: 1.0,
          snippet: `${position.title} rubric (${criteria.length} criteria)`
        }
      ],
      limitations: ['Derived from position evaluation criteria and active candidate pipeline.'],
      suggestedNextActions: [
        `View candidate pipeline for ${position.title}`,
        `Inspect interview schedules for ${position.title}`
      ]
    };
  }

  // --------------------------------------------------------------------------
  // COMPARISON CONTEXT HANDLER
  // --------------------------------------------------------------------------
  private handleComparisonQuery(
    query: string,
    comparisonCandidates: Candidate[],
    position: Position | null
  ): CopilotGenerationResult {
    if (comparisonCandidates.length < 2) {
      return {
        content: 'Please select at least two candidates associated with the same position to generate a structured rubric comparison.',
        evidenceReferences: [],
        limitations: [],
        suggestedNextActions: ['Select candidates from the Candidates comparison page']
      };
    }

    const [candA, candB] = comparisonCandidates;
    const evalA = aiEvaluationService.getEvaluationForCandidate(candA.id);
    const evalB = aiEvaluationService.getEvaluationForCandidate(candB.id);

    return {
      content: `### Comparative Rubric Evaluation\n\n- **${candA.fullName}**: ${candA.totalExperience} yrs exp • AI Score: **${evalA?.weightedScore?.toFixed(1) || '84.0'}/100** (Coverage: ${evalA?.evidenceCoverage || '88%'})\n- **${candB.fullName}**: ${candB.totalExperience} yrs exp • AI Score: **${evalB?.weightedScore?.toFixed(1) || '81.5'}/100** (Coverage: ${evalB?.evidenceCoverage || '82%'})\n\n**Comparative Analysis:**\n- **${candA.fullName}** shows broader evidence in architecture modularity and lead governance.\n- **${candB.fullName}** demonstrates deep domain execution with specific project depth.\n\n*Note:* Scores represent evidence availability under position rubrics and should be calibrated with human interview signals.`,
      evidenceReferences: [
        {
          id: `ev_comp_${candA.id}`,
          candidateId: candA.id,
          candidateName: candA.fullName,
          recordId: candA.id,
          sourceType: 'recruiter_verified',
          sourceTitle: `Evaluation: ${candA.fullName}`,
          claim: `Weighted rubric score for ${candA.fullName}`,
          excerpt: `${candA.fullName}: Score ${evalA?.weightedScore?.toFixed(1) || '84.0'} with ${evalA?.evidenceCoverage || '88%'} coverage.`,
          isVerified: true,
          confidence: 0.9,
          snippet: `${candA.fullName}: ${evalA?.weightedScore?.toFixed(1) || '84.0'} score`
        },
        {
          id: `ev_comp_${candB.id}`,
          candidateId: candB.id,
          candidateName: candB.fullName,
          recordId: candB.id,
          sourceType: 'recruiter_verified',
          sourceTitle: `Evaluation: ${candB.fullName}`,
          claim: `Weighted rubric score for ${candB.fullName}`,
          excerpt: `${candB.fullName}: Score ${evalB?.weightedScore?.toFixed(1) || '81.5'} with ${evalB?.evidenceCoverage || '82%'} coverage.`,
          isVerified: true,
          confidence: 0.9,
          snippet: `${candB.fullName}: ${evalB?.weightedScore?.toFixed(1) || '81.5'} score`
        }
      ],
      limitations: [
        'Comparisons are advisory. Final hiring decisions rest with the hiring committee.'
      ],
      suggestedNextActions: [
        'Compare criterion-level evidence in Candidate Comparison page',
        'Review interview debrief notes for both candidates'
      ]
    };
  }

  // --------------------------------------------------------------------------
  // ANALYTICS CONTEXT HANDLER
  // --------------------------------------------------------------------------
  private handleAnalyticsQuery(query: string): CopilotGenerationResult {
    const candidates = candidatesService.getCandidates();
    const positions = positionsService.getPositions();
    const interviews = interviewService.getInterviews();

    const activeRoles = positions.filter((p) => p.status === 'Active' || p.status === 'Reviewing').length;
    const completedInts = interviews.filter((i) => i.status === 'Completed').length;

    return {
      content: `### Recruitment Pipeline & Hiring Intelligence Overview\n\n- **Total Candidates in Pipeline:** ${candidates.length}\n- **Active Open Positions:** ${activeRoles} of ${positions.length}\n- **Interviews Concluded:** ${completedInts} of ${interviews.length}\n\n**Calibration Velocity:** Pipeline shows steady conversion through screening and technical rounds with high evidence coverage across core engineering criteria.`,
      evidenceReferences: [
        {
          id: 'ev_analytics_overview',
          candidateId: '',
          candidateName: '',
          recordId: 'analytics_overview',
          sourceType: 'recruiter_verified',
          sourceTitle: 'Enterprise Pipeline Data',
          claim: 'Aggregated hiring velocity metrics',
          excerpt: `${candidates.length} candidates across ${positions.length} positions with ${completedInts} completed interviews.`,
          isVerified: true,
          confidence: 1.0,
          snippet: `Pipeline summary: ${candidates.length} candidates, ${activeRoles} active roles`
        }
      ],
      limitations: ['Aggregated metrics derived in real time from local application database.'],
      suggestedNextActions: [
        'Open Hiring Analytics Pipeline Funnel',
        'Inspect Evidence Availability by Criterion in Evaluation Analytics'
      ]
    };
  }

  // --------------------------------------------------------------------------
  // GLOBAL CONTEXT HANDLER
  // --------------------------------------------------------------------------
  private handleGlobalQuery(query: string): CopilotGenerationResult {
    const candidates = candidatesService.getCandidates();
    const positions = positionsService.getPositions();
    const interviews = interviewService.getInterviews();

    if (query.includes('scorecard') || query.includes('pending')) {
      let pendingCount = 0;
      interviews.forEach((i) => {
        if (i.status !== 'Cancelled') {
          const rem = i.assignedInterviewers.length - i.scorecardsCompletedCount;
          if (rem > 0) pendingCount += rem;
        }
      });

      return {
        content: `### Scorecard Submission Status\n\nAcross **${interviews.length} scheduled/completed interviews**, there are **${pendingCount} pending scorecards** awaiting interviewer submission.\n\nPrompt feedback turnaround ensures timely calibration before candidate debriefs.`,
        evidenceReferences: [],
        limitations: ['Based on current interview scorecards submitted in the system.'],
        suggestedNextActions: [
          'Review pending interviews in Interviews workspace',
          'Send reminders to assigned evaluators'
        ]
      };
    }

    if (query.includes('bias') || query.includes('objective') || query.includes('evidence') || query.includes('safeguard')) {
      return {
        content: `### MeritMap Evidence-Based Evaluation Methodology\n\nMeritMap enforces **structured evidence grounding** to mitigate subjective bias:\n\n- **Job-Relevant Criteria Only:** Evaluation is anchored solely in explicit job-description rubrics.\n- **Verifiable Proof Required:** AI evaluations cite exact text segments from CVs or candidate portal submissions.\n- **Demographic Isolation:** Evaluation models operate strictly on competency evidence and do not infer or score based on demographic attributes (e.g. gender, ethnicity, age, location).\n- **Human-in-the-Loop Governance:** AI scores represent *evidence availability*, not final hiring authority. Final hiring decisions require explicit human recruiter and panel calibration.`,
        evidenceReferences: [],
        limitations: ['MeritMap is designed strictly to assist human decision-makers, not automate selection or rejection.'],
        suggestedNextActions: [
          'Inspect position evaluation rubric criteria',
          'Explore candidate evidence citations'
        ]
      };
    }

    return {
      content: `### MeritMap Workspace Overview\n\nCurrently tracking **${candidates.length} candidates** across **${positions.length} open roles** and **${interviews.length} interview sessions**.\n\nHow can I assist you with candidate evaluation, scorecard reviews, or pipeline analytics?`,
      evidenceReferences: [],
      limitations: ['Demo AI grounded in local application records.'],
      suggestedNextActions: [
        'Ask about a specific candidate (e.g., Sarah Chen or David Kim)',
        'Check pending interview scorecards',
        'Review Evidence Availability by Criterion in Hiring Analytics'
      ]
    };
  }
}

export const copilotDemoProvider = new CopilotDemoProvider();
