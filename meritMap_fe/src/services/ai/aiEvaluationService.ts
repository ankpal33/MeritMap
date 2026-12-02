import {
  CandidateEvaluation,
  EvaluationVersionHistory,
  EvaluationRating,
  CriterionAssessment,
  InterviewQuestion,
  CandidateStrength,
  CandidateDevelopmentArea
} from './aiTypes';
import { Candidate, Position } from '../../types';
import { AIProviderRegistry } from './aiProvider';
import { AIMockProvider } from './aiMockProvider';
import { AIResponseValidator } from './aiResponseValidator';
import { interviewService } from '../interviews/interviewService';
import {
  getHiringStateEpoch,
  isHiringStateEpochCurrent,
  registerHiringStateResetter
} from '../hiringStateRegistry';

const EVALUATIONS_STORAGE_KEY = 'meritmap_candidate_evaluations_v4';
const HISTORY_STORAGE_KEY = 'meritmap_eval_history_v4';

// Register default demo provider
const demoProvider = new AIMockProvider();
AIProviderRegistry.registerProvider('demo', demoProvider);
AIProviderRegistry.setActiveProvider('demo');

class AIEvaluationService {
  private evaluations: Map<string, CandidateEvaluation> = new Map();
  private history: Map<string, EvaluationVersionHistory[]> = new Map();
  /** Phase 0: once memory is cleared, persistence is suspended so stored data is never overwritten. */
  private memoryCleared = false;

  constructor() {
    this.loadFromStorage();
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Drops in-memory state only. Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.evaluations.clear();
    this.history.clear();
    this.memoryCleared = true;
  }

  private loadFromStorage(): void {
    try {
      const storedEvals = localStorage.getItem(EVALUATIONS_STORAGE_KEY);
      if (storedEvals) {
        const parsed = JSON.parse(storedEvals);
        Object.entries(parsed).forEach(([candId, evalData]) => {
          this.evaluations.set(candId, evalData as CandidateEvaluation);
        });
      }

      const storedHistory = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (storedHistory) {
        const parsedHist = JSON.parse(storedHistory);
        Object.entries(parsedHist).forEach(([candId, histList]) => {
          this.history.set(candId, histList as EvaluationVersionHistory[]);
        });
      }
    } catch (e) {
      console.error('Failed to load evaluations from storage:', e);
    }
  }

  private saveToStorage(): void {
    if (this.memoryCleared) return;

    try {
      const evalObj: Record<string, CandidateEvaluation> = {};
      this.evaluations.forEach((val, key) => {
        evalObj[key] = val;
      });
      localStorage.setItem(EVALUATIONS_STORAGE_KEY, JSON.stringify(evalObj));

      const histObj: Record<string, EvaluationVersionHistory[]> = {};
      this.history.forEach((val, key) => {
        histObj[key] = val;
      });
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(histObj));
    } catch (e) {
      console.error('Failed to save evaluations to storage:', e);
    }
  }

  /**
   * Retrieves active evaluation for a candidate.
   */
  public getEvaluationForCandidate(candidateId: string): CandidateEvaluation | null {
    return this.evaluations.get(candidateId) || null;
  }

  /**
   * Retrieves version history for a candidate's evaluations.
   */
  public getEvaluationHistory(candidateId: string): EvaluationVersionHistory[] {
    return this.history.get(candidateId) || [];
  }

  /**
   * Checks if an existing evaluation is outdated based on position criteria changes or candidate updates.
   */
  public checkIsOutdated(
    evaluation: CandidateEvaluation,
    position: Position,
    candidate: Candidate
  ): { isOutdated: boolean; reason?: string } {
    // 1. Check if position ID matches
    if (evaluation.positionId !== position.id) {
      return {
        isOutdated: true,
        reason: `Candidate was moved to a new position ("${position.title}").`
      };
    }

    // 2. Check if position evaluation criteria changed since snapshot
    const snapshot = evaluation.positionCriteriaSnapshot || [];
    const currentCriteria = position.evaluationCriteria || [];

    if (snapshot.length !== currentCriteria.length) {
      return {
        isOutdated: true,
        reason: 'Position evaluation criteria count or configuration has been modified.'
      };
    }

    for (let i = 0; i < currentCriteria.length; i++) {
      const cur = currentCriteria[i];
      const snap = snapshot.find((s) => s.id === cur.id);
      if (!snap || snap.weight !== cur.weight || snap.name !== cur.name) {
        return {
          isOutdated: true,
          reason: `Position criterion "${cur.name}" weight or definition was updated.`
        };
      }
    }

    // 3. Check if candidate CV was re-uploaded or modified after evaluation
    if (candidate.updatedAt && evaluation.generatedAt) {
      const candUpdated = new Date(candidate.updatedAt).getTime();
      const evalGenerated = new Date(evaluation.generatedAt).getTime();
      if (candUpdated > evalGenerated + 5000) {
        return {
          isOutdated: true,
          reason: 'Candidate CV profile or verified details were updated after evaluation was generated.'
        };
      }
    }

    // 4. Check if interview evidence or recruiter calibration was recorded after evaluation
    const candidateInterviews = interviewService.getInterviewsByCandidateId(candidate.id);
    const latestInterviewUpdates = candidateInterviews
      .filter((inv) => inv.status === 'Completed' || inv.scorecardsCompletedCount > 0)
      .map((inv) => new Date(inv.updatedAt).getTime());

    if (latestInterviewUpdates.length > 0 && evaluation.generatedAt) {
      const evalGenTime = new Date(evaluation.generatedAt).getTime();
      const maxInterviewTime = Math.max(...latestInterviewUpdates);
      if (maxInterviewTime > evalGenTime + 5000) {
        return {
          isOutdated: true,
          reason: 'New interview scorecard feedback or recruiter calibration debrief was recorded after this evaluation was generated.'
        };
      }
    }

    return { isOutdated: false };
  }

  /**
   * Generates or regenerates an evaluation using the active AI Provider.
   */
  public async generateEvaluation(
    candidate: Candidate,
    position: Position,
    rawCvText?: string
  ): Promise<CandidateEvaluation> {
    const provider = AIProviderRegistry.getActiveProvider();
    const existing = this.evaluations.get(candidate.id);
    const startEpoch = getHiringStateEpoch();

    // Generate fresh evaluation
    const rawEval = await provider.generateEvaluation(candidate, position, rawCvText);

    // Phase 0: the user/organization scope changed while the provider was working. The result
    // belongs to the previous scope, so it is returned to its (now stale) caller but never stored.
    if (!isHiringStateEpochCurrent(startEpoch)) {
      return AIResponseValidator.validateEvaluation(rawEval);
    }

    // Increment version if regenerating
    const newVersion = existing ? existing.evaluationVersion + 1 : 1;
    rawEval.evaluationVersion = newVersion;

    const validated = AIResponseValidator.validateEvaluation(rawEval);

    // Save to evaluations
    this.evaluations.set(candidate.id, validated);

    // Save to version history
    const historyList = this.history.get(candidate.id) || [];
    const historyEntry: EvaluationVersionHistory = {
      id: `hist_${candidate.id}_v${newVersion}_${Date.now()}`,
      evaluationId: validated.id,
      candidateId: candidate.id,
      version: newVersion,
      weightedScore: validated.weightedScore,
      evidenceCoverage: validated.evidenceCoverage,
      generatedAt: validated.generatedAt,
      provider: validated.provider,
      summary: `Version ${newVersion} generated by ${validated.provider}`,
      evaluationSnapshot: JSON.parse(JSON.stringify(validated))
    };

    historyList.unshift(historyEntry);
    this.history.set(candidate.id, historyList);

    this.saveToStorage();
    return validated;
  }

  /**
   * Human Review: Update rating for a specific criterion
   */
  public updateCriterionRating(
    candidateId: string,
    criterionId: string,
    newRating: EvaluationRating,
    notes?: string,
    reviewerName: string = 'Alex Rivera (Lead Recruiter)'
  ): CandidateEvaluation | null {
    const current = this.evaluations.get(candidateId);
    if (!current) return null;

    const updatedAssessments = current.criterionAssessments.map((a) => {
      if (a.criterionId === criterionId) {
        return {
          ...a,
          reviewerRatingOverride: newRating,
          numericScore: AIResponseValidator.getNumericScoreForRating(newRating),
          reviewerNotes: notes !== undefined ? notes : a.reviewerNotes,
          reviewerVerified: true,
          reviewedBy: reviewerName,
          reviewedAt: new Date().toISOString()
        };
      }
      return a;
    });

    const metrics = AIResponseValidator.calculateMetrics(updatedAssessments);
    const updatedEval: CandidateEvaluation = {
      ...current,
      criterionAssessments: updatedAssessments,
      weightedScore: metrics.weightedScore,
      evidenceCoverage: metrics.evidenceCoveragePercentage,
      metrics,
      status: 'In Review',
      updatedAt: new Date().toISOString()
    };

    this.evaluations.set(candidateId, updatedEval);
    this.saveToStorage();
    return updatedEval;
  }

  /**
   * Human Review: Mark criterion as verified or unverified
   */
  public verifyCriterion(
    candidateId: string,
    criterionId: string,
    verified: boolean,
    reviewerName: string = 'Alex Rivera (Lead Recruiter)'
  ): CandidateEvaluation | null {
    const current = this.evaluations.get(candidateId);
    if (!current) return null;

    const updatedAssessments = current.criterionAssessments.map((a) => {
      if (a.criterionId === criterionId) {
        return {
          ...a,
          reviewerVerified: verified,
          reviewedBy: reviewerName,
          reviewedAt: new Date().toISOString()
        };
      }
      return a;
    });

    const allVerified = updatedAssessments.every((a) => a.reviewerVerified);
    const updatedEval: CandidateEvaluation = {
      ...current,
      criterionAssessments: updatedAssessments,
      status: allVerified ? 'Verified' : 'In Review',
      updatedAt: new Date().toISOString()
    };

    this.evaluations.set(candidateId, updatedEval);
    this.saveToStorage();
    return updatedEval;
  }

  /**
   * Human Review: Flag incorrect or contested evidence
   */
  public flagIncorrectEvidence(
    candidateId: string,
    criterionId: string,
    isFlagged: boolean,
    reviewerNotes?: string
  ): CandidateEvaluation | null {
    const current = this.evaluations.get(candidateId);
    if (!current) return null;

    const updatedAssessments = current.criterionAssessments.map((a) => {
      if (a.criterionId === criterionId) {
        return {
          ...a,
          isFlaggedIncorrect: isFlagged,
          reviewerNotes: reviewerNotes || a.reviewerNotes,
          reviewedAt: new Date().toISOString()
        };
      }
      return a;
    });

    const updatedEval: CandidateEvaluation = {
      ...current,
      criterionAssessments: updatedAssessments,
      updatedAt: new Date().toISOString()
    };

    this.evaluations.set(candidateId, updatedEval);
    this.saveToStorage();
    return updatedEval;
  }

  /**
   * Interview Questions: Toggle save/star
   */
  public toggleSaveQuestion(candidateId: string, questionId: string): CandidateEvaluation | null {
    const current = this.evaluations.get(candidateId);
    if (!current) return null;

    const updatedQuestions = current.interviewQuestions.map((q) => {
      if (q.id === questionId) {
        return { ...q, saved: !q.saved };
      }
      return q;
    });

    const updatedEval: CandidateEvaluation = {
      ...current,
      interviewQuestions: updatedQuestions,
      updatedAt: new Date().toISOString()
    };

    this.evaluations.set(candidateId, updatedEval);
    this.saveToStorage();
    return updatedEval;
  }

  /**
   * Interview Questions: Add custom question
   */
  public addCustomQuestion(
    candidateId: string,
    question: Omit<InterviewQuestion, 'id'>
  ): CandidateEvaluation | null {
    const current = this.evaluations.get(candidateId);
    if (!current) return null;

    const newQ: InterviewQuestion = {
      ...question,
      id: `custom_q_${Date.now()}`,
      isCustom: true
    };

    const updatedEval: CandidateEvaluation = {
      ...current,
      interviewQuestions: [newQ, ...current.interviewQuestions],
      updatedAt: new Date().toISOString()
    };

    this.evaluations.set(candidateId, updatedEval);
    this.saveToStorage();
    return updatedEval;
  }

  /**
   * Interview Questions: Remove question
   */
  public removeQuestion(candidateId: string, questionId: string): CandidateEvaluation | null {
    const current = this.evaluations.get(candidateId);
    if (!current) return null;

    const updatedQuestions = current.interviewQuestions.filter((q) => q.id !== questionId);
    const updatedEval: CandidateEvaluation = {
      ...current,
      interviewQuestions: updatedQuestions,
      updatedAt: new Date().toISOString()
    };

    this.evaluations.set(candidateId, updatedEval);
    this.saveToStorage();
    return updatedEval;
  }
}

export const aiEvaluationService = new AIEvaluationService();
