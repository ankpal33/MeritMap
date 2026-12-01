import {
  Interview,
  InterviewerScorecard,
  RecruiterCalibrationDecision,
  Position,
  ScorecardRating
} from '../../types';
import { interviewScorecardService } from './interviewScorecardService';
import { candidatesService } from '../candidatesService';

export interface CriterionCalibrationRow {
  criterionId: string;
  criterionName: string;
  interviewerRatings: {
    interviewerId: string;
    interviewerName: string;
    interviewerRole: string;
    rating: ScorecardRating;
    evidenceNotes: string;
  }[];
  averageRating: number | null; // purely descriptive stat
  hasDivergence: boolean;
  divergenceNotes?: string;
}

export interface CalibrationSummary {
  interviewId: string;
  totalScorecards: number;
  submittedScorecards: number;
  isFullySubmitted: boolean;
  criteriaRows: CriterionCalibrationRow[];
  recommendations: {
    interviewerName: string;
    interviewerRole: string;
    recommendation: string;
    observations: string;
  }[];
  agreements: string[];
  divergences: string[];
  existingDecision?: RecruiterCalibrationDecision;
}

class InterviewCalibrationService {
  /**
   * Generates a comprehensive calibration comparison matrix for an interview.
   */
  public getCalibrationSummary(
    interview: Interview,
    position?: Position | null
  ): CalibrationSummary {
    const scorecards = interviewScorecardService.getScorecardsForInterview(interview.id);
    const submittedScorecards = scorecards.filter((sc) => sc.status === 'Submitted');
    const isFullySubmitted =
      submittedScorecards.length > 0 &&
      submittedScorecards.length === interview.assignedInterviewers.length;

    // Build criteria list from position or collected scorecards
    const criteriaMap = new Map<string, string>();
    if (position?.evaluationCriteria) {
      position.evaluationCriteria.forEach((c) => criteriaMap.set(c.id, c.name));
    }
    scorecards.forEach((sc) => {
      Object.values(sc.criterionScores).forEach((cs) => {
        if (!criteriaMap.has(cs.criterionId)) {
          criteriaMap.set(cs.criterionId, cs.criterionName);
        }
      });
    });

    const criteriaRows: CriterionCalibrationRow[] = [];
    const agreements: string[] = [];
    const divergences: string[] = [];

    criteriaMap.forEach((critName, critId) => {
      const interviewerRatings = submittedScorecards.map((sc) => {
        const score = sc.criterionScores[critId];
        return {
          interviewerId: sc.interviewerId,
          interviewerName: sc.interviewerName,
          interviewerRole: sc.interviewerRole,
          rating: (score?.rating !== undefined ? score.rating : 'Not Assessed') as ScorecardRating,
          evidenceNotes: score?.evidenceNotes || 'No specific notes recorded.'
        };
      });

      const numericRatings: number[] = interviewerRatings
        .map((r) => r.rating)
        .filter((r): r is 1 | 2 | 3 | 4 | 5 => typeof r === 'number');

      let avg: number | null = null;
      let hasDivergence = false;
      let divNotes = '';

      if (numericRatings.length > 0) {
        const sum = numericRatings.reduce((acc, val) => acc + val, 0);
        avg = parseFloat((sum / numericRatings.length).toFixed(1));

        const min = Math.min(...numericRatings);
        const max = Math.max(...numericRatings);
        const diff = max - min;

        if (diff >= 2) {
          hasDivergence = true;
          divNotes = `Rating gap of ${diff} points across interviewers (Min: ${min}, Max: ${max}). Calibration discussion recommended.`;
          divergences.push(`Divergence on "${critName}": ratings range from ${min}/5 to ${max}/5.`);
        } else if (diff <= 1 && numericRatings.length >= 2) {
          agreements.push(`Strong alignment on "${critName}" (Ratings: ${numericRatings.join(', ')}/5).`);
        }
      }

      criteriaRows.push({
        criterionId: critId,
        criterionName: critName,
        interviewerRatings,
        averageRating: avg,
        hasDivergence,
        divergenceNotes: divNotes
      });
    });

    const recommendations = submittedScorecards.map((sc) => ({
      interviewerName: sc.interviewerName,
      interviewerRole: sc.interviewerRole,
      recommendation: sc.overallRecommendation || 'No Recommendation',
      observations: sc.overallObservations || 'No general observations entered.'
    }));

    // Check for conflicting overall recommendations
    const recValues = submittedScorecards.map((sc) => sc.overallRecommendation).filter(Boolean);
    const hasHire = recValues.some((r) => r === 'Hire' || r === 'Strong Hire');
    const hasNoHire = recValues.some((r) => r === 'No Hire' || r === 'Strong No Hire');
    if (hasHire && hasNoHire) {
      divergences.unshift('Conflicting hiring recommendations detected across evaluators (Hire vs. No Hire). Focus debrief on resolving these opposing perspectives.');
    }

    return {
      interviewId: interview.id,
      totalScorecards: interview.assignedInterviewers.length,
      submittedScorecards: submittedScorecards.length,
      isFullySubmitted,
      criteriaRows,
      recommendations,
      agreements,
      divergences,
      existingDecision: interview.calibrationDecision
    };
  }

  /**
   * Saves recruiter calibration decision for an interview.
   */
  public saveCalibrationDecision(
    interview: Interview,
    decision: Omit<RecruiterCalibrationDecision, 'id' | 'calibratedAt'>
  ): RecruiterCalibrationDecision {
    const calibratedDecision: RecruiterCalibrationDecision = {
      id: `cal_${interview.id}_${Date.now()}`,
      interviewId: interview.id,
      candidateId: interview.candidateId,
      recruiterName: decision.recruiterName || 'Alex Rivera (Lead Recruiter)',
      calibratedAt: new Date().toISOString(),
      finalAssessment: decision.finalAssessment,
      calibrationNotes: decision.calibrationNotes,
      agreementsSummary: decision.agreementsSummary,
      disagreementsSummary: decision.disagreementsSummary,
      actionItems: decision.actionItems || []
    };

    // Log candidate activity
    candidatesService.addCandidateActivity({
      candidateId: interview.candidateId,
      action: 'Interview Round Calibrated',
      description: `Recruiter recorded final calibration assessment: "${calibratedDecision.finalAssessment}" for "${interview.title}".`,
      actorName: calibratedDecision.recruiterName
    });

    return calibratedDecision;
  }
}

export const interviewCalibrationService = new InterviewCalibrationService();
