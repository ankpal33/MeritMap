import {
  InterviewerScorecard,
  Interview,
  AssignedInterviewer,
  Position,
  OverallRecommendation,
  ScorecardRating
} from '../../types';
import { SEED_SCORECARDS } from './interviewSeedService';
import { candidatesService } from '../candidatesService';
import { registerHiringStateResetter } from '../hiringStateRegistry';

const SCORECARDS_STORAGE_KEY = 'meritmap_interview_scorecards_v6';

class InterviewScorecardService {
  private scorecards: Map<string, InterviewerScorecard> = new Map();
  /** Phase 0: once memory is cleared, persistence is suspended so stored data is never overwritten. */
  private memoryCleared = false;

  constructor() {
    this.loadFromStorage();
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Drops in-memory state only. Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.scorecards.clear();
    this.memoryCleared = true;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(SCORECARDS_STORAGE_KEY);
      if (stored) {
        const parsed: InterviewerScorecard[] = JSON.parse(stored);
        parsed.forEach((sc) => this.scorecards.set(sc.id, sc));
      } else {
        SEED_SCORECARDS.forEach((sc) => this.scorecards.set(sc.id, sc));
        this.saveToStorage();
      }
    } catch (e) {
      console.error('Failed to load scorecards from storage:', e);
      SEED_SCORECARDS.forEach((sc) => this.scorecards.set(sc.id, sc));
    }
  }

  private saveToStorage(): void {
    if (this.memoryCleared) return;
    try {
      const array = Array.from(this.scorecards.values());
      localStorage.setItem(SCORECARDS_STORAGE_KEY, JSON.stringify(array));
    } catch (e) {
      console.error('Failed to save scorecards to storage:', e);
    }
  }

  public getScorecardsForInterview(interviewId: string): InterviewerScorecard[] {
    return Array.from(this.scorecards.values()).filter(
      (sc) => sc.interviewId === interviewId
    );
  }

  public getScorecardsForCandidate(candidateId: string): InterviewerScorecard[] {
    return Array.from(this.scorecards.values()).filter(
      (sc) => sc.candidateId === candidateId
    );
  }

  public getScorecard(id: string): InterviewerScorecard | null {
    return this.scorecards.get(id) || null;
  }

  public getScorecardForInterviewer(
    interviewId: string,
    interviewerId: string
  ): InterviewerScorecard | null {
    const list = this.getScorecardsForInterview(interviewId);
    return list.find((sc) => sc.interviewerId === interviewerId) || null;
  }

  /**
   * Initializes or returns a scorecard for an assigned interviewer on an interview.
   */
  public getOrCreateScorecard(
    interview: Interview,
    interviewer: AssignedInterviewer,
    position?: Position | null
  ): InterviewerScorecard {
    const existing = this.getScorecardForInterviewer(interview.id, interviewer.id);
    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    const scId = `sc_${interviewer.id}_${interview.id}_${Date.now()}`;

    // Initialize criterion scores from position criteria
    const criterionScores: Record<string, any> = {};
    if (position?.evaluationCriteria) {
      position.evaluationCriteria.forEach((crit) => {
        criterionScores[crit.id] = {
          criterionId: crit.id,
          criterionName: crit.name,
          rating: 'Not Assessed',
          evidenceNotes: '',
          confidence: 'Medium'
        };
      });
    }

    // Initialize question feedback
    const questionFeedback: Record<string, any> = {};
    (interview.questions || []).forEach((q) => {
      questionFeedback[q.id] = {
        questionId: q.id,
        questionText: q.questionText,
        notes: '',
        rating: 'Not Assessed'
      };
    });

    const newScorecard: InterviewerScorecard = {
      id: scId,
      interviewId: interview.id,
      interviewerId: interviewer.id,
      interviewerName: interviewer.name,
      interviewerEmail: interviewer.email,
      interviewerRole: interviewer.role,
      candidateId: interview.candidateId,
      criterionScores,
      questionFeedback,
      overallRecommendation: null,
      overallObservations: '',
      status: 'Draft',
      lastUpdatedAt: now
    };

    this.scorecards.set(scId, newScorecard);
    this.saveToStorage();
    return newScorecard;
  }

  /**
   * Saves a draft of the interviewer scorecard.
   */
  public saveDraft(scorecard: InterviewerScorecard): InterviewerScorecard {
    const updated: InterviewerScorecard = {
      ...scorecard,
      lastUpdatedAt: new Date().toISOString()
    };
    this.scorecards.set(scorecard.id, updated);
    this.saveToStorage();
    return updated;
  }

  /**
   * Submits a scorecard. Once submitted, it is locked against further edits unless reopened.
   */
  public submitScorecard(scorecard: InterviewerScorecard): InterviewerScorecard {
    const now = new Date().toISOString();
    const isRevision = scorecard.revisions && scorecard.revisions.length > 0;
    const revNum = isRevision ? scorecard.revisions!.length + 1 : 1;

    const finalScorecard: InterviewerScorecard = {
      ...scorecard,
      status: 'Submitted',
      submittedAt: now,
      lastUpdatedAt: now,
      revisionNumber: revNum,
      isReopened: false
    };

    this.scorecards.set(scorecard.id, finalScorecard);
    this.saveToStorage();

    // Log candidate activity
    candidatesService.addCandidateActivity({
      candidateId: scorecard.candidateId,
      action: isRevision ? 'Interview Scorecard Revised & Resubmitted' : 'Interview Scorecard Submitted',
      description: isRevision
        ? `${scorecard.interviewerName} (${scorecard.interviewerRole}) resubmitted revised scorecard (Revision ${revNum}) with recommendation: "${scorecard.overallRecommendation || 'Submitted'}".`
        : `${scorecard.interviewerName} (${scorecard.interviewerRole}) submitted interview scorecard with recommendation: "${scorecard.overallRecommendation || 'Submitted'}".`,
      actorName: scorecard.interviewerName
    });

    // Update candidate timestamp to trigger evaluation staleness
    const cand = candidatesService.getCandidateById(scorecard.candidateId);
    if (cand) {
      candidatesService.updateCandidate(cand.id, {
        updatedAt: now
      });
    }

    return finalScorecard;
  }

  /**
   * Recruiter explicitly reopens a submitted scorecard for clarification.
   * Preserves historical submitted feedback in revision history.
   */
  public reopenScorecard(
    scorecardId: string,
    reason: string,
    recruiterName: string = 'Alex Rivera (Lead Recruiter)'
  ): InterviewerScorecard | null {
    const sc = this.scorecards.get(scorecardId);
    if (!sc) return null;

    const now = new Date().toISOString();

    // Preserve historical snapshot in revisions list
    const archivedSnapshot = {
      revisionNumber: sc.revisionNumber || 1,
      submittedAt: sc.submittedAt || sc.lastUpdatedAt,
      criterionScores: JSON.parse(JSON.stringify(sc.criterionScores)),
      questionFeedback: JSON.parse(JSON.stringify(sc.questionFeedback)),
      overallRecommendation: sc.overallRecommendation,
      overallObservations: sc.overallObservations,
      reopenedAt: now,
      reopenedBy: recruiterName,
      reopenReason: reason
    };

    const revisions = sc.revisions ? [...sc.revisions, archivedSnapshot] : [archivedSnapshot];

    const reopened: InterviewerScorecard = {
      ...sc,
      status: 'Draft',
      isReopened: true,
      reopenedAt: now,
      reopenedBy: recruiterName,
      reopenReason: reason,
      revisions,
      lastUpdatedAt: now
    };

    this.scorecards.set(scorecardId, reopened);
    this.saveToStorage();

    candidatesService.addCandidateActivity({
      candidateId: sc.candidateId,
      action: 'Scorecard Reopened for Clarification',
      description: `${recruiterName} reopened ${sc.interviewerName}'s scorecard (Revision ${archivedSnapshot.revisionNumber}): "${reason}".`,
      actorName: recruiterName
    });

    return reopened;
  }

  /**
   * Resets all scorecards to initial seed data.
   */
  public resetToSeed(): void {
    if (this.memoryCleared) return;
    this.scorecards.clear();
    SEED_SCORECARDS.forEach((sc) => this.scorecards.set(sc.id, sc));
    this.saveToStorage();
  }
}

export const interviewScorecardService = new InterviewScorecardService();
