import {
  RecruiterDecisionRecord,
  RecruiterDecisionPrepPacket,
  DecisionStatus,
  Candidate,
  Position
} from '../../types';
import { candidatesService } from '../candidatesService';
import { positionsService } from '../positionsService';
import { aiEvaluationService } from '../ai/aiEvaluationService';
import { interviewService } from '../interviews/interviewService';
import { evidenceGapService } from './evidenceGapService';
import { registerHiringStateResetter } from '../hiringStateRegistry';

const DECISIONS_STORAGE_KEY = 'meritmap_recruiter_decisions_v7';

const SEED_DECISIONS: RecruiterDecisionRecord[] = [
  {
    id: 'dec_david_kim_01',
    candidateId: 'cand_david_kim',
    candidateName: 'David Kim',
    positionId: 'pos_04',
    positionTitle: 'Senior Frontend Platform Architect',
    decision: 'Proceed',
    decisionOutcome: 'advance_to_next_stage',
    recruiterName: 'Alex Rivera (Lead Technical Recruiter)',
    decidedBy: 'Alex Rivera (Lead Technical Recruiter)',
    decisionNotes: 'Outstanding technical performance across both architectural evaluation and Round 2 system design. Consensus hire recommendation from Sarah Lin and Marcus Brody.',
    rationaleNotes: 'Outstanding technical performance across both architectural evaluation and Round 2 system design. Consensus hire recommendation from Sarah Lin and Marcus Brody.',
    strengthsSummary: 'Deep mastery of React 19 concurrent patterns, micro-frontend module federation, and Core Web Vitals optimization.',
    concernsSummary: 'None noted. Minor follow-up on mobile responsive token parity during team onboarding.',
    confidenceScore: 92,
    readinessState: 'ready_for_decision',
    addressedGapsCount: 0,
    decidedAt: '2025-05-07T14:00:00Z',
    nextSteps: [
      'Finalize executive debrief with VP of Product',
      'Prepare senior platform architect offer package'
    ]
  }
];

class RecruiterDecisionService {
  private decisions: Map<string, RecruiterDecisionRecord> = new Map();
  /** Phase 0: once memory is cleared, persistence is suspended so stored data is never overwritten. */
  private memoryCleared = false;

  constructor() {
    this.loadFromStorage();
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Drops in-memory state only. Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.decisions.clear();
    this.memoryCleared = true;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(DECISIONS_STORAGE_KEY);
      if (stored) {
        const parsed: RecruiterDecisionRecord[] = JSON.parse(stored);
        parsed.forEach((d) => this.decisions.set(d.candidateId, d));
      } else {
        SEED_DECISIONS.forEach((d) => this.decisions.set(d.candidateId, d));
        this.saveToStorage();
      }
    } catch (e) {
      console.error('Failed to load recruiter decisions:', e);
      SEED_DECISIONS.forEach((d) => this.decisions.set(d.candidateId, d));
    }
  }

  private saveToStorage(): void {
    if (this.memoryCleared) return;
    try {
      const array = Array.from(this.decisions.values());
      localStorage.setItem(DECISIONS_STORAGE_KEY, JSON.stringify(array));
    } catch (e) {
      console.error('Failed to save recruiter decisions:', e);
    }
  }

  public getDecisionForCandidate(candidateId: string): RecruiterDecisionRecord | null {
    return this.decisions.get(candidateId) || null;
  }

  public getDecisions(): RecruiterDecisionRecord[] {
    return Array.from(this.decisions.values()).sort(
      (a, b) => new Date(b.decidedAt).getTime() - new Date(a.decidedAt).getTime()
    );
  }

  public saveDecision(decision: Omit<RecruiterDecisionRecord, 'id' | 'decidedAt'>): RecruiterDecisionRecord {
    const now = new Date().toISOString();
    const record: RecruiterDecisionRecord = {
      ...decision,
      id: `dec_${Date.now()}`,
      decidedAt: now
    };

    this.decisions.set(record.candidateId, record);
    this.saveToStorage();
    return record;
  }

  public saveDecisionRecord(record: RecruiterDecisionRecord): void {
    this.decisions.set(record.candidateId, record);
    this.saveToStorage();
  }

  /**
   * Generates a pre-decision packet verifying evidence completeness, scorecards, and open gaps.
   */
  public generateDecisionPrepPacket(candidateId: string): RecruiterDecisionPrepPacket | null {
    const candidate = candidatesService.getCandidateById(candidateId);
    if (!candidate) return null;

    const position = positionsService.getPositionById(candidate.positionId);
    const evalData = aiEvaluationService.getEvaluationForCandidate(candidateId);
    const allGaps = evidenceGapService.getEvidenceGaps(candidate.positionId);
    const candidateGaps = allGaps.filter(g => g.candidateId === candidateId && g.status !== 'Resolved' && g.status !== 'addressed' && g.status !== 'Dismissed' && g.status !== 'dismissed');

    const missingCriteria: string[] = [];
    let assessedCount = 0;

    if (evalData?.criterionAssessments) {
      assessedCount = evalData.criterionAssessments.length;
      evalData.criterionAssessments.forEach(ca => {
        if (ca.rating === 'Insufficient Information' || ca.rating === 'Not Evidenced') {
          missingCriteria.push(`${ca.criterionName}: ${ca.rating}`);
        }
      });
    }

    const coverage = parseInt(String(evalData?.evidenceCoverage || '75').replace('%', '')) || 75;
    const weightedScore = evalData?.weightedScore || 70;

    let readinessStatus: RecruiterDecisionPrepPacket['readinessStatus'] = 'ready_for_decision';
    if (candidateGaps.length >= 2 || missingCriteria.length >= 2 || coverage < 50) {
      readinessStatus = 'insufficient_evidence';
    } else if (candidateGaps.length > 0 || missingCriteria.length > 0 || coverage < 75) {
      readinessStatus = 'caution_gaps_exist';
    }

    let recommendedAction = `Candidate demonstrates solid alignment (${weightedScore}% fit). Verified evidence covers the role's core expectations.`;
    if (readinessStatus === 'insufficient_evidence') {
      recommendedAction = `Address missing criteria (${missingCriteria.join(', ')}) before final debrief.`;
    } else if (readinessStatus === 'caution_gaps_exist') {
      recommendedAction = `Clarify remaining ${candidateGaps.length} evidence gaps during calibration.`;
    }

    return {
      candidateId: candidate.id,
      candidateName: candidate.fullName,
      positionId: position?.id || candidate.positionId,
      positionTitle: position?.title || 'Open Position',
      overallReadinessScore: Math.min(100, Math.round((coverage * 0.5) + (weightedScore * 0.5))),
      readinessStatus,
      scorecardCoverage: coverage,
      evaluatedCriteriaCount: assessedCount,
      openGapsCount: candidateGaps.length,
      recommendedAction,
      missingEvidenceCriteria: missingCriteria
    };
  }
}

export const recruiterDecisionService = new RecruiterDecisionService();
