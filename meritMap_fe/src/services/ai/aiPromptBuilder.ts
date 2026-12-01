import { Candidate, Position } from '../../types';

export interface EvaluationPromptPayload {
  systemPrompt: string;
  userPrompt: string;
  contextData: {
    candidateProfile: {
      name: string;
      currentRole: string;
      totalExperience: number;
      skills: string[];
      experiences: {
        company: string;
        designation: string;
        duration: string;
        responsibilities: string[];
      }[];
    };
    positionFramework: {
      title: string;
      department: string;
      requiredSkills: string[];
      preferredSkills: string[];
      criteria: {
        id: string;
        name: string;
        weight: number;
        isMandatory: boolean;
        evidenceGuidance: string;
      }[];
    };
  };
}

export class AIPromptBuilder {
  /**
   * Constructs an objective, grounded evaluation prompt.
   * Ground rule: Never invent candidate credentials. Never score unevidenced skills as 0.
   */
  public static buildEvaluationPrompt(
    candidate: Candidate,
    position: Position,
    rawCvText?: string
  ): EvaluationPromptPayload {
    const candidateProfile = {
      name: candidate.fullName,
      currentRole: candidate.designation,
      totalExperience: candidate.totalExperience,
      skills: candidate.extractedProfile?.skills?.map((s) => s.name) || [],
      experiences:
        candidate.extractedProfile?.experiences?.map((exp) => ({
          company: exp.company,
          designation: exp.designation,
          duration: `${exp.startDate} - ${exp.endDate}`,
          responsibilities: exp.responsibilities || []
        })) || []
    };

    const positionFramework = {
      title: position.title,
      department: position.department,
      requiredSkills: position.requiredSkills || [],
      preferredSkills: position.preferredSkills || [],
      criteria:
        position.evaluationCriteria?.map((c) => ({
          id: c.id,
          name: c.name,
          weight: c.weight,
          isMandatory: c.mandatory,
          evidenceGuidance: c.evidenceGuidance
        })) || []
    };

    const systemPrompt = `You are MeritMap's objective Candidate Intelligence AI Engine.
Your task is to evaluate the provided candidate's verifiable CV evidence strictly against the position's configured evaluation criteria.

ANTI-HALLUCINATION & OBJECTIVITY RULES:
1. ONLY cite evidence directly present in the candidate's CV text.
2. NEVER invent achievements, companies, dates, or competencies.
3. Categorize each criterion into:
   - "Excellent": Extensive, verifiable senior-level evidence with direct project impact.
   - "Good": Solid verifiable evidence meeting the core expectations.
   - "Partial": Introductory or adjacent evidence, or limited project scope.
   - "Not Evidenced": The CV does not mention or demonstrate this requirement. (Do NOT treat this as a confirmed negative).
   - "Insufficient Information": Some vague mention exists, but lacks verifiable details.
4. Provide verbatim quote citations for every evidenced claim.
5. Identify areas needing recruiter investigation and generate targeted interview questions.`;

    const userPrompt = `Evaluate Candidate "${candidate.fullName}" for the position "${position.title}" in ${position.department}.

POSITION CRITERIA:
${JSON.stringify(positionFramework.criteria, null, 2)}

CANDIDATE CV PROFILE:
${JSON.stringify(candidateProfile, null, 2)}

${rawCvText ? `FULL EXTRACTED CV TEXT:\n${rawCvText.slice(0, 4000)}` : ''}

Output a strictly validated JSON structure conforming to the MeritMap CandidateEvaluation schema.`;

    return {
      systemPrompt,
      userPrompt,
      contextData: {
        candidateProfile,
        positionFramework
      }
    };
  }

  /**
   * Constructs a contextual prompt for MeritMap Copilot queries.
   */
  public static buildCopilotPrompt(
    query: string,
    candidate?: Candidate | null,
    position?: Position | null
  ): string {
    let contextStr = '';
    if (candidate) {
      contextStr += `Active Candidate Context: ${candidate.fullName} (${candidate.designation}, ${candidate.totalExperience} yrs exp, Applied for: ${candidate.positionTitle || 'Position'}).\n`;
    }
    if (position) {
      contextStr += `Active Position Context: ${position.title} (${position.department}, Criteria count: ${position.evaluationCriteria?.length || 0}).\n`;
    }

    return `System: MeritMap Enterprise Copilot.
${contextStr}
User Query: "${query}"
Answer concisely, grounding all statements in verifiable evidence. If data is missing or incomplete, explicitly state that human verification is required.`;
  }
}
