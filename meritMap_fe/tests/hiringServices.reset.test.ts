import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Phase 0 containment: clearing in-memory hiring state must NEVER delete or overwrite legacy
 * localStorage data. Each test seeds the legacy keys with sentinel JSON, loads the real services
 * (module-level singletons, so the module registry is reset per test), triggers the reset, then
 * tries to read and write through the services and compares storage byte-for-byte.
 */

const SENTINEL_KEYS: Readonly<Record<string, string>> = {
  meritmap_positions_store_v2: JSON.stringify([{ id: 'pos_sentinel', title: 'Sentinel Role' }]),
  meritmap_candidates_store_v3: JSON.stringify([
    { id: 'cand_sentinel', name: 'Sentinel Person', positionId: 'pos_sentinel' },
  ]),
  meritmap_activities_store_v3: JSON.stringify({ cand_sentinel: [{ id: 'act_sentinel' }] }),
  meritmap_evidences_store_v3: JSON.stringify({ cand_sentinel: [{ id: 'ev_sentinel' }] }),
  meritmap_interviews_v6: JSON.stringify([
    { id: 'int_sentinel', candidateId: 'cand_sentinel', assignedInterviewers: [] },
  ]),
  meritmap_interview_scorecards_v6: JSON.stringify([{ id: 'sc_sentinel' }]),
  meritmap_invitations_v5: JSON.stringify([{ id: 'inv_sentinel' }]),
  meritmap_portal_submissions_v5: JSON.stringify([{ id: 'sub_sentinel', invitationId: 'inv_sentinel' }]),
  meritmap_submission_reviews_v5: JSON.stringify([{ id: 'rev_sentinel', submissionId: 'sub_sentinel' }]),
  meritmap_candidate_evaluations_v4: JSON.stringify({ cand_sentinel: { id: 'eval_sentinel' } }),
  meritmap_eval_history_v4: JSON.stringify({ cand_sentinel: [{ id: 'hist_sentinel' }] }),
  meritmap_copilot_conversations_v7: JSON.stringify([
    { id: 'conv_sentinel', title: 'x', messages: [], updatedAt: '2025-01-01T00:00:00Z' },
  ]),
  meritmap_recruiter_decisions_v7: JSON.stringify([{ id: 'dec_sentinel', candidateId: 'cand_sentinel' }]),
  meritmap_evidence_gaps_status_v7: JSON.stringify({ gap_sentinel: 'Resolved' }),
  meritmap_sidebar_collapsed: 'true',
};

function snapshotStorage(): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key !== null) out[key] = localStorage.getItem(key);
  }
  return out;
}

describe('hiring services: in-memory reset (Phase 0)', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    Object.entries(SENTINEL_KEYS).forEach(([key, value]) => localStorage.setItem(key, value));
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('loads the stored data before a reset, proving the test exercises real state', async () => {
    const { positionsService } = await import('../src/services/positionsService');
    const { interviewService } = await import('../src/services/interviews/interviewService');
    const { recruiterDecisionService } = await import(
      '../src/services/decisionIntelligence/recruiterDecisionService'
    );

    expect(positionsService.getPositions().map((p) => p.id)).toEqual(['pos_sentinel']);
    expect(interviewService.getInterviews().length).toBeGreaterThan(0);
    expect(recruiterDecisionService.getDecisions().length).toBeGreaterThan(0);
  });

  it('empties every singleton after resetHiringState()', async () => {
    const { resetHiringState } = await import('../src/services/hiringStateRegistry');
    const { positionsService } = await import('../src/services/positionsService');
    const { candidatesService } = await import('../src/services/candidatesService');
    const { interviewService } = await import('../src/services/interviews/interviewService');
    const { interviewScorecardService } = await import(
      '../src/services/interviews/interviewScorecardService'
    );
    const { candidateInvitationService } = await import(
      '../src/services/portal/candidateInvitationService'
    );
    const { candidatePortalService } = await import('../src/services/portal/candidatePortalService');
    const { candidateSubmissionService } = await import(
      '../src/services/portal/candidateSubmissionService'
    );
    const { aiEvaluationService } = await import('../src/services/ai/aiEvaluationService');
    const { copilotHistoryService } = await import('../src/services/copilot/copilotHistoryService');
    const { recruiterDecisionService } = await import(
      '../src/services/decisionIntelligence/recruiterDecisionService'
    );

    // Touch each one first so the module-level load has really happened.
    expect(positionsService.getPositions().length).toBeGreaterThan(0);
    expect(candidatesService.getCandidates().length).toBeGreaterThan(0);

    resetHiringState();

    expect(positionsService.getPositions()).toEqual([]);
    expect(candidatesService.getCandidates()).toEqual([]);
    expect(candidatesService.getCandidateEvidences('cand_sentinel')).toEqual([]);
    expect(candidatesService.getCandidateActivities('cand_sentinel')).toEqual([]);
    expect(interviewService.getInterviews()).toEqual([]);
    expect(interviewScorecardService.getScorecardsForCandidate('cand_sentinel')).toEqual([]);
    expect(candidateInvitationService.getInvitations()).toEqual([]);
    expect(candidatePortalService.getSubmissionByInvitationId('inv_sentinel')).toBeNull();
    expect(candidateSubmissionService.getReviewForSubmission('sub_sentinel')).toBeNull();
    expect(aiEvaluationService.getEvaluationForCandidate('cand_sentinel')).toBeNull();
    expect(copilotHistoryService.getConversations()).toEqual([]);
    expect(recruiterDecisionService.getDecisions()).toEqual([]);
  });

  it('never deletes or rewrites localStorage, even when callers try to write after a reset', async () => {
    const { resetHiringState } = await import('../src/services/hiringStateRegistry');
    const { positionsService } = await import('../src/services/positionsService');
    const { candidatesService } = await import('../src/services/candidatesService');
    const { interviewService } = await import('../src/services/interviews/interviewService');
    const { interviewScorecardService } = await import(
      '../src/services/interviews/interviewScorecardService'
    );
    const { candidateInvitationService } = await import(
      '../src/services/portal/candidateInvitationService'
    );
    const { copilotHistoryService } = await import('../src/services/copilot/copilotHistoryService');
    const { recruiterDecisionService } = await import(
      '../src/services/decisionIntelligence/recruiterDecisionService'
    );
    const { evidenceGapService } = await import(
      '../src/services/decisionIntelligence/evidenceGapService'
    );
    const { aiEvaluationService } = await import('../src/services/ai/aiEvaluationService');

    const removeItem = vi.spyOn(Storage.prototype, 'removeItem');
    const clear = vi.spyOn(Storage.prototype, 'clear');
    const setItem = vi.spyOn(Storage.prototype, 'setItem');

    const before = snapshotStorage();
    resetHiringState();

    // Every kind of write a screen could still trigger, including the old "reset" actions.
    positionsService.resetToDefaults();
    candidatesService.resetToDefaults();
    interviewService.resetToSeed();
    interviewScorecardService.resetToSeed();
    candidatesService.addCandidateActivity({
      candidateId: 'cand_x',
      action: 'a',
      description: 'd',
      actorName: 'n',
    });
    candidatesService.saveCandidateEvidences('cand_x', []);
    candidateInvitationService.getInvitations();
    copilotHistoryService.createConversation();
    recruiterDecisionService.saveDecisionRecord({
      id: 'dec_new',
      candidateId: 'cand_new',
    } as Parameters<typeof recruiterDecisionService.saveDecisionRecord>[0]);
    evidenceGapService.updateGapStatus('gap_new', 'Resolved');
    aiEvaluationService.getEvaluationForCandidate('cand_x');

    expect(removeItem).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(snapshotStorage()).toEqual(before);
    expect(localStorage.getItem('meritmap_sidebar_collapsed')).toBe('true');
  });

  it('does not touch IndexedDB when resetting', async () => {
    const open = vi.fn();
    const deleteDatabase = vi.fn();
    vi.stubGlobal('indexedDB', { open, deleteDatabase });
    try {
      const { resetHiringState } = await import('../src/services/hiringStateRegistry');
      await import('../src/services/candidatesService');
      resetHiringState();
      expect(deleteDatabase).not.toHaveBeenCalled();
      expect(open).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('hiring services: late async results from a previous scope (Phase 0)', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    Object.entries(SENTINEL_KEYS).forEach(([key, value]) => localStorage.setItem(key, value));
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('does not store an AI evaluation that finishes after the scope was reset', async () => {
    const { resetHiringState } = await import('../src/services/hiringStateRegistry');
    const { aiEvaluationService } = await import('../src/services/ai/aiEvaluationService');
    const { AIProviderRegistry } = await import('../src/services/ai/aiProvider');

    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const evaluation = {
      id: 'eval_late',
      candidateId: 'cand_late',
      positionId: 'pos_late',
      evaluationVersion: 1,
      criterionAssessments: [],
    };
    AIProviderRegistry.registerProvider('late', {
      name: 'late',
      version: '0',
      isDemo: true,
      generateEvaluation: async () => {
        await gate;
        return { ...evaluation } as never;
      },
      generateInterviewQuestions: async () => [],
    } as never);
    AIProviderRegistry.setActiveProvider('late');

    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const pending = aiEvaluationService.generateEvaluation(
      { id: 'cand_late' } as never,
      { id: 'pos_late' } as never,
    );

    resetHiringState(); // organization/user switched while the provider was still working
    release();
    await pending;

    expect(aiEvaluationService.getEvaluationForCandidate('cand_late')).toBeNull();
    expect(aiEvaluationService.getEvaluationHistory('cand_late')).toEqual([]);
    expect(setItem).not.toHaveBeenCalled();
  });
});
