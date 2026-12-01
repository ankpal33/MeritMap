import {
  Candidate,
  Position,
  CandidateEvidence,
  EvidenceStatus
} from '../types';

export class CandidateEvidenceService {
  /**
   * Generate transparent preliminary evidence mappings between candidate profile & position criteria
   */
  public generatePreliminaryEvidence(
    candidate: Candidate,
    position: Position
  ): CandidateEvidence[] {
    const candidateSkills = (candidate.extractedProfile?.skills || []).map((s) => s.name.toLowerCase());
    const candidateRaw = (candidate.extractedProfile?.rawTextPreview || '').toLowerCase();
    const candidateExpYears = candidate.totalExperience || 0;

    return position.evaluationCriteria.map((criterion, index) => {
      let status: EvidenceStatus = 'Needs Human Review';
      let evidenceText = '';
      let relevantInfo = '';
      const cNameLower = criterion.name.toLowerCase();

      // Check for Technical Skills criterion
      if (cNameLower.includes('technical') || cNameLower.includes('architecture') || cNameLower.includes('system')) {
        const matchedRequired = position.requiredSkills.filter((req) =>
          candidateSkills.includes(req.toLowerCase()) || candidateRaw.includes(req.toLowerCase())
        );

        if (matchedRequired.length === position.requiredSkills.length && matchedRequired.length > 0) {
          status = 'Evidence Found';
          evidenceText = `CV explicitly mentions all required core technologies: ${matchedRequired.join(', ')}.`;
          relevantInfo = `Verified matching skills: ${matchedRequired.join(', ')}`;
        } else if (matchedRequired.length > 0) {
          status = 'Partial Evidence';
          evidenceText = `Found keyword mentions for ${matchedRequired.length} of ${position.requiredSkills.length} required skills (${matchedRequired.join(', ')}).`;
          relevantInfo = `Missing or unverified: ${position.requiredSkills.filter(r => !matchedRequired.includes(r)).join(', ')}`;
        } else {
          status = 'Not Found';
          evidenceText = 'No direct evidence of required core technical primitives detected in extracted text.';
          relevantInfo = 'Requires manual verification during technical screen.';
        }
      }
      // Check for Relevant Experience / Tenure criterion
      else if (cNameLower.includes('experience') || cNameLower.includes('tenure') || cNameLower.includes('track record')) {
        if (candidateExpYears >= position.minExperience) {
          status = 'Evidence Found';
          evidenceText = `Candidate has approximately ${candidateExpYears} years of verified experience (Role benchmark: ${position.minExperience}-${position.maxExperience} yrs).`;
          relevantInfo = `Current position: ${candidate.designation} at ${candidate.currentCompany}`;
        } else if (candidateExpYears >= Math.max(1, position.minExperience - 2)) {
          status = 'Partial Evidence';
          evidenceText = `Candidate has ~${candidateExpYears} yrs experience, slightly below the role target of ${position.minExperience} yrs.`;
          relevantInfo = 'Evaluate senior project depth and scope.';
        } else {
          status = 'Not Found';
          evidenceText = `Extracted experience (~${candidateExpYears} yrs) does not meet the minimum requirement (${position.minExperience} yrs).`;
        }
      }
      // Concurrency, Performance, ML or Domain specific
      else if (cNameLower.includes('concurrency') || cNameLower.includes('optimization') || cNameLower.includes('ml') || cNameLower.includes('design')) {
        const expMatch = candidate.extractedProfile?.experiences?.find((e) =>
          e.responsibilities?.some(r => r.toLowerCase().includes('scale') || r.toLowerCase().includes('performance') || r.toLowerCase().includes('design') || r.toLowerCase().includes('model'))
        );

        if (expMatch) {
          status = 'Evidence Found';
          evidenceText = `Previous responsibilities at ${expMatch.company} cite high-scale performance and architecture delivery.`;
          relevantInfo = expMatch.responsibilities[0] || '';
        } else {
          status = 'Needs Human Review';
          evidenceText = 'Evidence of deep domain specialization requires recruiter or interviewer rubric calibration.';
          relevantInfo = `Guidance: ${criterion.evidenceGuidance}`;
        }
      }
      // Leadership, Communication & Collaboration
      else if (cNameLower.includes('leadership') || cNameLower.includes('mentorship') || cNameLower.includes('communication') || cNameLower.includes('collaboration')) {
        const leadExp = candidate.extractedProfile?.experiences?.some((e) =>
          e.responsibilities?.some(r => /mentor|lead|rfcs|cross-functional|architected|collaborat/i.test(r))
        );

        if (leadExp) {
          status = 'Evidence Found';
          evidenceText = 'Employment records indicate cross-functional leadership, RFC contributions, or peer mentorship.';
          relevantInfo = 'Verified in past role responsibilities.';
        } else {
          status = 'Needs Human Review';
          evidenceText = 'Interpersonal and leadership competencies to be assessed during live behavioral rounds.';
          relevantInfo = `Guidance: ${criterion.evidenceGuidance}`;
        }
      }
      // Fallback
      else {
        status = 'Needs Human Review';
        evidenceText = `Preliminary CV screening pending interviewer assessment. Review against: ${criterion.evidenceGuidance}`;
        relevantInfo = criterion.description;
      }

      return {
        id: `ev_${candidate.id}_${criterion.id || index}`,
        candidateId: candidate.id,
        criterionId: criterion.id,
        criterionName: criterion.name,
        criterionWeight: criterion.weight,
        isMandatory: criterion.mandatory,
        evidenceText,
        sourceSection: 'CV Document & Work History',
        evidenceStatus: status,
        relevantCandidateInfo: relevantInfo,
        lastUpdated: new Date().toISOString()
      };
    });
  }
}

export const candidateEvidenceService = new CandidateEvidenceService();
