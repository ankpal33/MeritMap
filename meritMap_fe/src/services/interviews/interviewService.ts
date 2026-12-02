import {
  Interview,
  InterviewStatus,
  InterviewRound,
  AssignedInterviewer,
  InterviewQuestion,
  RecruiterCalibrationDecision
} from '../../types';
import { SEED_INTERVIEWS } from './interviewSeedService';
import { interviewScorecardService } from './interviewScorecardService';
import { interviewCalibrationService } from './interviewCalibrationService';
import { candidatesService } from '../candidatesService';
import { positionsService } from '../positionsService';
import { registerHiringStateResetter } from '../hiringStateRegistry';

const INTERVIEWS_STORAGE_KEY = 'meritmap_interviews_v6';

export interface InterviewSummaryMetrics {
  totalInterviews: number;
  upcomingInterviews: number;
  completedInterviews: number;
  inProgressInterviews: number;
  pendingScorecards: number;
  calibratedInterviews: number;
}

class InterviewService {
  private interviews: Map<string, Interview> = new Map();
  /** Phase 0: once memory is cleared, persistence is suspended so stored data is never overwritten. */
  private memoryCleared = false;

  constructor() {
    this.loadFromStorage();
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Drops in-memory state only. Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.interviews.clear();
    this.memoryCleared = true;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(INTERVIEWS_STORAGE_KEY);
      if (stored) {
        const parsed: Interview[] = JSON.parse(stored);
        parsed.forEach((inv) => this.interviews.set(inv.id, inv));
      } else {
        SEED_INTERVIEWS.forEach((inv) => this.interviews.set(inv.id, inv));
        this.saveToStorage();
      }
    } catch (e) {
      console.error('Failed to load interviews from storage:', e);
      SEED_INTERVIEWS.forEach((inv) => this.interviews.set(inv.id, inv));
    }
  }

  private saveToStorage(): void {
    if (this.memoryCleared) return;
    try {
      const array = Array.from(this.interviews.values());
      localStorage.setItem(INTERVIEWS_STORAGE_KEY, JSON.stringify(array));
    } catch (e) {
      console.error('Failed to save interviews to storage:', e);
    }
  }

  public getInterviews(): Interview[] {
    return Array.from(this.interviews.values())
      .map((inv) => this.hydrateScorecardCounts(inv))
      .sort((a, b) => new Date(`${b.date}T${b.startTime}`).getTime() - new Date(`${a.date}T${a.startTime}`).getTime());
  }

  public getInterviewById(id: string): Interview | null {
    const inv = this.interviews.get(id);
    if (!inv) return null;
    return this.hydrateScorecardCounts(inv);
  }

  public getInterviewsByCandidateId(candidateId: string): Interview[] {
    return this.getInterviews().filter((inv) => inv.candidateId === candidateId);
  }

  public getInterviewsByPositionId(positionId: string): Interview[] {
    return this.getInterviews().filter((inv) => inv.positionId === positionId);
  }

  /**
   * Refreshes dynamic scorecard completed count from scorecard service
   */
  private hydrateScorecardCounts(interview: Interview): Interview {
    const scorecards = interviewScorecardService.getScorecardsForInterview(interview.id);
    const completed = scorecards.filter((sc) => sc.status === 'Submitted').length;
    return {
      ...interview,
      scorecardsCount: interview.assignedInterviewers.length,
      scorecardsCompletedCount: completed
    };
  }

  /**
   * Creates a new interview record and logs activity.
   */
  public createInterview(payload: {
    candidateId: string;
    positionId: string;
    title: string;
    round: InterviewRound;
    customRoundName?: string;
    date: string;
    startTime: string;
    durationMinutes: number;
    timeZone?: string;
    mode: 'Online' | 'In-person';
    meetingLocationOrUrl: string;
    assignedInterviewers: AssignedInterviewer[];
    questions: InterviewQuestion[];
    notes?: string;
  }): Interview {
    const candidate = candidatesService.getCandidateById(payload.candidateId);
    if (!candidate) {
      throw new Error(`Candidate with ID "${payload.candidateId}" not found.`);
    }

    const position = positionsService.getPositionById(payload.positionId);
    const posTitle = position?.title || candidate.positionTitle || 'Open Position';
    const posDept = position?.department || candidate.positionDepartment || 'Engineering';

    const now = new Date().toISOString();
    const id = `int_${candidate.id}_${Date.now()}`;

    const newInterview: Interview = {
      id,
      candidateId: candidate.id,
      candidateName: candidate.fullName,
      candidateEmail: candidate.email,
      candidateAvatar: candidate.avatar,
      positionId: payload.positionId,
      positionTitle: posTitle,
      positionDepartment: posDept,
      title: payload.title,
      round: payload.round,
      customRoundName: payload.customRoundName,
      date: payload.date,
      startTime: payload.startTime,
      durationMinutes: payload.durationMinutes,
      timeZone: payload.timeZone || 'PST (UTC-8)',
      mode: payload.mode,
      meetingLocationOrUrl: payload.meetingLocationOrUrl,
      assignedInterviewers: payload.assignedInterviewers,
      questions: payload.questions.map((q) => ({ ...q, interviewId: id })),
      status: 'Scheduled',
      notes: payload.notes,
      scorecardsCount: payload.assignedInterviewers.length,
      scorecardsCompletedCount: 0,
      createdAt: now,
      updatedAt: now
    };

    this.interviews.set(id, newInterview);
    this.saveToStorage();

    // Update candidate stage if still in CV Review or New
    if (candidate.applicationStatus === 'New' || candidate.applicationStatus === 'CV Review' || candidate.applicationStatus === 'Shortlisted') {
      candidatesService.updateCandidate(candidate.id, {
        applicationStatus: 'Interviewing'
      });
    }

    // Add activity log
    candidatesService.addCandidateActivity({
      candidateId: candidate.id,
      action: 'Interview Round Scheduled',
      description: `Scheduled "${payload.title}" on ${payload.date} at ${payload.startTime} with ${payload.assignedInterviewers.map((i) => i.name).join(', ')}.`,
      actorName: 'Alex Rivera (Lead Recruiter)'
    });

    return newInterview;
  }

  /**
   * Updates an existing interview.
   */
  public updateInterview(id: string, updates: Partial<Interview>): Interview | null {
    const existing = this.interviews.get(id);
    if (!existing) return null;

    const updated: Interview = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.interviews.set(id, updated);
    this.saveToStorage();

    candidatesService.addCandidateActivity({
      candidateId: existing.candidateId,
      action: 'Interview Details Updated',
      description: `Updated schedule / kit for "${updated.title}".`,
      actorName: 'Alex Rivera'
    });

    return updated;
  }

  /**
   * Completes an interview.
   */
  public completeInterview(id: string): Interview | null {
    return this.updateInterview(id, { status: 'Completed' });
  }

  /**
   * Cancels an interview.
   */
  public cancelInterview(id: string, reason?: string): Interview | null {
    const existing = this.interviews.get(id);
    if (!existing) return null;

    const updated = this.updateInterview(id, {
      status: 'Cancelled',
      notes: reason ? `${existing.notes ? existing.notes + ' | ' : ''}Cancelled: ${reason}` : existing.notes
    });

    candidatesService.addCandidateActivity({
      candidateId: existing.candidateId,
      action: 'Interview Cancelled',
      description: `Cancelled interview "${existing.title}". Reason: ${reason || 'Schedule Conflict'}.`,
      actorName: 'Alex Rivera'
    });

    return updated;
  }

  /**
   * Deletes a draft interview.
   */
  public deleteInterview(id: string): boolean {
    const existing = this.interviews.get(id);
    if (!existing) return false;

    this.interviews.delete(id);
    this.saveToStorage();
    return true;
  }

  /**
   * Records calibration decision on the interview and marks candidate evaluation stale for re-calibration.
   */
  public calibrateInterview(
    interviewId: string,
    decision: Omit<RecruiterCalibrationDecision, 'id' | 'calibratedAt'>
  ): Interview | null {
    const interview = this.interviews.get(interviewId);
    if (!interview) return null;

    const savedDecision = interviewCalibrationService.saveCalibrationDecision(interview, decision);
    const updated: Interview = {
      ...interview,
      status: 'Completed',
      calibrationDecision: savedDecision,
      updatedAt: new Date().toISOString()
    };

    this.interviews.set(interviewId, updated);
    this.saveToStorage();

    // Trigger candidate update timestamp so AI evaluation detects new interview evidence
    const cand = candidatesService.getCandidateById(interview.candidateId);
    if (cand) {
      candidatesService.updateCandidate(cand.id, {
        updatedAt: new Date().toISOString()
      });
    }

    return updated;
  }

  /**
   * Computes summary metrics for top-level stats bar.
   */
  public getSummaryMetrics(): InterviewSummaryMetrics {
    const list = this.getInterviews();
    const today = new Date().toISOString().split('T')[0];

    const upcoming = list.filter((i) => i.status === 'Scheduled' && i.date >= today).length;
    const completed = list.filter((i) => i.status === 'Completed').length;
    const inProgress = list.filter((i) => i.status === 'In Progress').length;
    const calibrated = list.filter((i) => i.calibrationDecision !== undefined).length;

    // Calculate pending scorecards
    let pendingScorecards = 0;
    list.forEach((i) => {
      if (i.status === 'Scheduled' || i.status === 'In Progress' || i.status === 'Completed') {
        const remaining = i.assignedInterviewers.length - i.scorecardsCompletedCount;
        if (remaining > 0) pendingScorecards += remaining;
      }
    });

    return {
      totalInterviews: list.length,
      upcomingInterviews: upcoming,
      completedInterviews: completed,
      inProgressInterviews: inProgress,
      pendingScorecards,
      calibratedInterviews: calibrated
    };
  }

  /**
   * Resets all interview and scorecard data to initial seeds.
   */
  public resetToSeed(): void {
    if (this.memoryCleared) return;
    this.interviews.clear();
    SEED_INTERVIEWS.forEach((inv) => this.interviews.set(inv.id, inv));
    this.saveToStorage();
    interviewScorecardService.resetToSeed();
  }
}

export const interviewService = new InterviewService();
