import { EvidenceGapItem, Candidate, Position } from '../../types';
import { candidatesService } from '../candidatesService';
import { positionsService } from '../positionsService';
import { aiEvaluationService } from '../ai/aiEvaluationService';
import { candidatePortalService } from '../portal/candidatePortalService';
import { interviewService } from '../interviews/interviewService';
import { interviewScorecardService } from '../interviews/interviewScorecardService';
import { registerHiringStateResetter } from '../hiringStateRegistry';

const EVIDENCE_GAP_STATUS_KEY = 'meritmap_evidence_gaps_status_v7';

class EvidenceGapService {
  private resolvedGapIds: Set<string> = new Set();
  private gapStatusOverrides: Map<string, EvidenceGapItem['status']> = new Map();
  /** Phase 0: once memory is cleared, persistence is suspended so stored data is never overwritten. */
  private memoryCleared = false;

  constructor() {
    this.loadFromStorage();
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Drops in-memory state only. Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.resolvedGapIds.clear();
    this.gapStatusOverrides.clear();
    this.memoryCleared = true;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(EVIDENCE_GAP_STATUS_KEY);
      if (stored) {
        const parsed: Record<string, EvidenceGapItem['status']> = JSON.parse(stored);
        Object.entries(parsed).forEach(([id, st]) => {
          this.gapStatusOverrides.set(id, st);
          if (st === 'Resolved' || st === 'addressed' || st === 'Dismissed' || st === 'dismissed') {
            this.resolvedGapIds.add(id);
          }
        });
      }
    } catch (e) {
      console.error('Failed to load evidence gap statuses:', e);
    }
  }

  private saveToStorage(): void {
    if (this.memoryCleared) return;
    try {
      const obj: Record<string, string> = {};
      this.gapStatusOverrides.forEach((v, k) => {
        obj[k] = v;
      });
      localStorage.setItem(EVIDENCE_GAP_STATUS_KEY, JSON.stringify(obj));
    } catch (e) {
      console.error('Failed to save evidence gap statuses:', e);
    }
  }

  /**
   * Dynamically scans candidate portfolios and returns actionable evidence gaps.
   */
  public getEvidenceGaps(positionId?: string): EvidenceGapItem[] {
    const candidates = positionId && positionId !== 'All' && positionId !== 'all'
      ? candidatesService.getCandidatesByPositionId(positionId)
      : candidatesService.getCandidates();

    const positions = positionsService.getPositions();
    const gaps: EvidenceGapItem[] = [];

    candidates.forEach((cand: Candidate) => {
      const pos = positions.find((p) => p.id === cand.positionId);
      if (!pos) return;

      const evalData = aiEvaluationService.getEvaluationForCandidate(cand.id);
      const submission = candidatePortalService.getSubmissionByCandidateId(cand.id);
      const interviews = interviewService.getInterviewsByCandidateId(cand.id);

      // 1. Check Stale Evaluation
      if (evalData) {
        const staleCheck = aiEvaluationService.checkIsOutdated(evalData, pos, cand);
        if (staleCheck.isOutdated) {
          const gapId = `gap_stale_${cand.id}`;
          const currentStatus = this.gapStatusOverrides.get(gapId) || 'open';
          gaps.push({
            id: gapId,
            candidateId: cand.id,
            candidateName: cand.fullName,
            candidateAvatar: cand.avatar,
            positionId: pos.id,
            positionTitle: pos.title,
            title: `Outdated Evaluation for ${cand.fullName}`,
            description: `AI evaluation is outdated: ${staleCheck.reason}`,
            recommendation: 'Regenerate AI Candidate Evaluation with latest evidence and verified data.',
            category: 'unassessed_criteria',
            gapType: 'stale_ai_evaluation',
            severity: 'medium',
            explanation: `AI evaluation is outdated: ${staleCheck.reason}`,
            suggestedNextAction: 'Regenerate AI Candidate Evaluation with latest evidence and verified data.',
            status: currentStatus,
            createdAt: cand.updatedAt || new Date().toISOString()
          });
        }
      }

      // 2. Check Criteria with Insufficient Evidence
      if (evalData?.criterionAssessments) {
        evalData.criterionAssessments.forEach((ca) => {
          if (ca.rating === 'Insufficient Information' || ca.rating === 'Not Evidenced' || ca.rating === 'Partial') {
            const gapId = `gap_insufficient_${cand.id}_${ca.criterionId}`;
            const currentStatus = this.gapStatusOverrides.get(gapId) || 'open';
            gaps.push({
              id: gapId,
              candidateId: cand.id,
              candidateName: cand.fullName,
              candidateAvatar: cand.avatar,
              positionId: pos.id,
              positionTitle: pos.title,
              criterionId: ca.criterionId,
              criterionName: ca.criterionName,
              title: `Sparse Documentation: ${ca.criterionName}`,
              description: `Criterion assessment rating is "${ca.rating}". Evidence summary: ${ca.evidenceSummary || 'No direct proof found in CV.'}`,
              recommendation: `Assign targeted rubric question assessing "${ca.criterionName}" in the next interview round.`,
              category: 'insufficient_evidence',
              gapType: 'insufficient_cv_evidence',
              severity: ca.rating === 'Not Evidenced' ? 'high' : 'medium',
              explanation: `Insufficient documentation for "${ca.criterionName}".`,
              suggestedNextAction: `Assign targeted rubric question assessing "${ca.criterionName}" in the next interview round.`,
              status: currentStatus,
              createdAt: evalData.generatedAt
            });
          }
        });
      }

      // 3. Check Unverified Candidate Portal Claims
      if (submission && submission.provenanceMap) {
        const pendingEdits = Object.entries(submission.provenanceMap).filter(
          ([_, prov]: [string, any]) => prov?.reviewStatus === 'Pending' && (prov?.source === 'candidate_edited' || prov?.source === 'candidate_provided')
        );

        if (pendingEdits.length > 0) {
          const gapId = `gap_unverified_${cand.id}`;
          const currentStatus = this.gapStatusOverrides.get(gapId) || 'open';
          gaps.push({
            id: gapId,
            candidateId: cand.id,
            candidateName: cand.fullName,
            candidateAvatar: cand.avatar,
            positionId: pos.id,
            positionTitle: pos.title,
            title: `Unverified Candidate Self-Reports (${pendingEdits.length})`,
            description: `${cand.fullName} submitted ${pendingEdits.length} self-reported profile updates that have not yet been verified by a recruiter.`,
            recommendation: 'Verify submitted portal claims and compare against repository or portfolio links.',
            category: 'unverified_claim',
            gapType: 'unverified_candidate_claim',
            severity: 'medium',
            explanation: `${cand.fullName} submitted self-reported updates awaiting recruiter verification.`,
            suggestedNextAction: 'Review candidate portal submissions and verify claims with evidence references.',
            status: currentStatus,
            createdAt: submission.submittedAt || new Date().toISOString()
          });
        }
      }

      // 4. Check Evaluator Scorecard Divergence in Interviews
      interviews.forEach((inv) => {
        if (inv.status === 'Completed') {
          const scorecards = interviewScorecardService.getScorecardsForInterview(inv.id);
          if (scorecards.length >= 2) {
            const ratings = scorecards.map((s) => {
              if (s.overallRecommendation === 'Strong Hire') return 5;
              if (s.overallRecommendation === 'Hire') return 4;
              if (s.overallRecommendation === 'Neutral / Leaning') return 3;
              if (s.overallRecommendation === 'No Hire') return 2;
              return 1;
            });
            const maxR = Math.max(...ratings);
            const minR = Math.min(...ratings);
            if (maxR - minR >= 2) {
              const gapId = `gap_divergence_${inv.id}`;
              const currentStatus = this.gapStatusOverrides.get(gapId) || 'open';
              gaps.push({
                id: gapId,
                candidateId: cand.id,
                candidateName: cand.fullName,
                candidateAvatar: cand.avatar,
                positionId: pos.id,
                positionTitle: pos.title,
                title: `Panel Divergence in ${inv.round}`,
                description: `Interviewer recommendations range from ${minR}/5 to ${maxR}/5 across panel evaluators.`,
                recommendation: 'Conduct formal calibration debrief to align rubric standard before making final hiring decision.',
                category: 'divergent_evaluations',
                gapType: 'evaluator_rating_divergence',
                severity: 'high',
                explanation: `Significant rating variance detected among interviewers for ${inv.round}.`,
                suggestedNextAction: 'Hold a calibration session with all interviewers to reconcile scorecards.',
                status: currentStatus,
                createdAt: inv.date || inv.createdAt || new Date().toISOString()
              });
            }
          }
        }
      });
    });

    return gaps;
  }

  public scanAllGaps(positionId?: string): EvidenceGapItem[] {
    return this.getEvidenceGaps(positionId);
  }

  public updateGapStatus(gapId: string, status: EvidenceGapItem['status']): void {
    this.gapStatusOverrides.set(gapId, status);
    if (status === 'Resolved' || status === 'addressed' || status === 'Dismissed' || status === 'dismissed') {
      this.resolvedGapIds.add(gapId);
    } else {
      this.resolvedGapIds.delete(gapId);
    }
    this.saveToStorage();
  }

  public resolveGap(gapId: string): void {
    this.updateGapStatus(gapId, 'Resolved');
  }
}

export const evidenceGapService = new EvidenceGapService();
