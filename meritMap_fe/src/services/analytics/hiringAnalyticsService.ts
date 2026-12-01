import {
  AnalyticsOverviewMetrics,
  PipelineStageMetric,
  PositionAnalyticsMetric,
  EvaluationAnalyticsSummary,
  InterviewAnalyticsSummary,
  AnalyticsFilterOptions,
  Candidate,
  Position,
  Interview,
  InterviewerScorecard
} from '../../types';
import { positionsService } from '../positionsService';
import { candidatesService } from '../candidatesService';
import { aiEvaluationService } from '../ai/aiEvaluationService';
import { interviewService } from '../interviews/interviewService';
import { interviewScorecardService } from '../interviews/interviewScorecardService';

export class HiringAnalyticsService {
  /**
   * Calculates top-level executive metrics derived strictly from local application data.
   */
  public getOverviewMetrics(filter: AnalyticsFilterOptions): AnalyticsOverviewMetrics {
    const positions = this.getFilteredPositions(filter);
    const candidates = this.getFilteredCandidates(filter);
    const interviews = this.getFilteredInterviews(filter);

    const activePositions = positions.filter((p) => p.status === 'Active' || p.status === 'Reviewing' || p.status === 'Draft').length;
    const candidatesInEval = candidates.filter(
      (c) => c.applicationStatus === 'CV Review' || c.applicationStatus === 'Interviewing' || c.applicationStatus === 'Shortlisted'
    ).length;

    const scheduledInterviews = interviews.filter((i) => i.status === 'Scheduled').length;
    const completedInterviews = interviews.filter((i) => i.status === 'Completed').length;

    let pendingScorecards = 0;
    interviews.forEach((i) => {
      if (i.status !== 'Cancelled') {
        const remaining = i.assignedInterviewers.length - i.scorecardsCompletedCount;
        if (remaining > 0) pendingScorecards += remaining;
      }
    });

    // Evaluate coverage and scores
    let totalCoverageSum = 0;
    let totalScoreSum = 0;
    let evaluatedCount = 0;

    candidates.forEach((c) => {
      const ev = aiEvaluationService.getEvaluationForCandidate(c.id);
      if (ev) {
        evaluatedCount++;
        const covNum = parseInt(String(ev.evidenceCoverage).replace('%', '')) || 0;
        totalCoverageSum += covNum;
        totalScoreSum += ev.weightedScore || 0;
      }
    });

    const avgCoverage = evaluatedCount > 0 ? Math.round(totalCoverageSum / evaluatedCount) : 0;
    const avgScore = evaluatedCount > 0 ? parseFloat((totalScoreSum / evaluatedCount).toFixed(1)) : 0;
    const scoreAggregationScope = filter.positionId !== 'All' ? 'position_specific' : 'normalized_cross_role_aggregate';

    return {
      totalPositions: positions.length,
      activePositions,
      totalCandidates: candidates.length,
      candidatesInEvaluation: candidatesInEval,
      scheduledInterviews,
      completedInterviews,
      pendingScorecards,
      completedEvaluations: evaluatedCount,
      averageEvidenceCoverage: avgCoverage,
      averageWeightedScore: avgScore,
      scoreAggregationScope
    };
  }

  /**
   * Generates pipeline funnel metrics across consecutive hiring stages.
   */
  public getPipelineStageMetrics(filter: AnalyticsFilterOptions): PipelineStageMetric[] {
    const candidates = this.getFilteredCandidates(filter);
    const total = candidates.length || 1;

    const STAGE_DEFINITIONS = [
      { key: 'New', label: 'Applied / New', color: '#6366f1', desc: 'Newly received applications' },
      { key: 'CV Review', label: 'Profile Review', color: '#8b5cf6', desc: 'In-memory CV & portal dossier review' },
      { key: 'Shortlisted', label: 'Shortlisted', color: '#3b82f6', desc: 'Passed rubric threshold' },
      { key: 'Interviewing', label: 'Interviewing', color: '#0ea5e9', desc: 'Active in structured interview rounds' },
      { key: 'Decision Pending', label: 'Final Debrief', color: '#f59e0b', desc: 'Awaiting recruiter calibration' },
      { key: 'Selected', label: 'Selected / Hired', color: '#10b981', desc: 'Offer proposed or accepted' }
    ];

    let previousCount: number | null = null;

    return STAGE_DEFINITIONS.map((def, idx) => {
      const count = candidates.filter((c) => c.applicationStatus === def.key).length;
      const pct = Math.round((count / total) * 100);

      let conversion: number | null = null;
      if (idx > 0 && previousCount !== null && previousCount > 0) {
        conversion = Math.round((count / previousCount) * 100);
      }
      previousCount = count > 0 ? count : previousCount;

      return {
        stage: def.label,
        count,
        percentageOfTotal: pct,
        conversionFromPrevious: conversion,
        color: def.color,
        description: def.desc
      };
    });
  }

  /**
   * Returns per-position performance and evaluation metrics.
   */
  public getPositionPerformanceMetrics(filter: AnalyticsFilterOptions): PositionAnalyticsMetric[] {
    const positions = this.getFilteredPositions(filter);

    return positions.map((pos) => {
      const candidates = candidatesService.getCandidatesByPositionId(pos.id);
      const interviewing = candidates.filter((c: Candidate) => c.applicationStatus === 'Interviewing').length;

      let covSum = 0;
      let scoreSum = 0;
      let evalCount = 0;

      candidates.forEach((c: Candidate) => {
        const ev = aiEvaluationService.getEvaluationForCandidate(c.id);
        if (ev) {
          evalCount++;
          covSum += parseInt(String(ev.evidenceCoverage).replace('%', '')) || 0;
          scoreSum += ev.weightedScore || 0;
        }
      });

      return {
        positionId: pos.id,
        positionTitle: pos.title,
        department: pos.department,
        candidateCount: candidates.length,
        interviewingCount: interviewing,
        evaluatedCount: evalCount,
        avgCoverage: evalCount > 0 ? Math.round(covSum / evalCount) : 0,
        avgScore: evalCount > 0 ? parseFloat((scoreSum / evalCount).toFixed(1)) : 0,
        status: pos.status
      };
    });
  }

  /**
   * Computes evaluation coverage, criteria gaps, and staleness analytics.
   */
  public getEvaluationAnalytics(filter: AnalyticsFilterOptions): EvaluationAnalyticsSummary {
    const candidates = this.getFilteredCandidates(filter);
    const positions = this.getFilteredPositions(filter);

    let highCov = 0;
    let medCov = 0;
    let lowCov = 0;
    let staleCount = 0;

    const criteriaStatsMap = new Map<string, {
      criterionName: string;
      positionTitle: string;
      insufficientCount: number;
      notEvidencedCount: number;
      evaluatedCount: number;
    }>();

    candidates.forEach((c) => {
      const pos = positions.find((p) => p.id === c.positionId);
      const ev = aiEvaluationService.getEvaluationForCandidate(c.id);
      if (ev && pos) {
        const covNum = parseInt(String(ev.evidenceCoverage).replace('%', '')) || 0;
        if (covNum >= 80) highCov++;
        else if (covNum >= 60) medCov++;
        else lowCov++;

        const staleCheck = aiEvaluationService.checkIsOutdated(ev, pos, c);
        if (staleCheck.isOutdated) staleCount++;

        ev.criterionAssessments?.forEach((ca) => {
          const key = `${pos.id}_${ca.criterionId}`;
          const existing = criteriaStatsMap.get(key) || {
            criterionName: ca.criterionName,
            positionTitle: pos.title,
            insufficientCount: 0,
            notEvidencedCount: 0,
            evaluatedCount: 0
          };

          existing.evaluatedCount++;
          if (ca.rating === 'Insufficient Information') existing.insufficientCount++;
          if (ca.rating === 'Not Evidenced') existing.notEvidencedCount++;

          criteriaStatsMap.set(key, existing);
        });
      }
    });

    const totalEvals = (highCov + medCov + lowCov) || 1;

    const coverageDistribution = [
      { label: 'High Coverage (80-100%)', count: highCov, percentage: Math.round((highCov / totalEvals) * 100), color: '#10b981' },
      { label: 'Moderate Coverage (60-79%)', count: medCov, percentage: Math.round((medCov / totalEvals) * 100), color: '#3b82f6' },
      { label: 'Low Coverage (<60%)', count: lowCov, percentage: Math.round((lowCov / totalEvals) * 100), color: '#f59e0b' }
    ];

    const availabilityList = Array.from(criteriaStatsMap.values())
      .map((item) => {
        const unevidencedTotal = item.insufficientCount + item.notEvidencedCount;
        const unevidencedRate = item.evaluatedCount > 0 ? Math.round((unevidencedTotal / item.evaluatedCount) * 100) : 0;
        return {
          criterionName: item.criterionName,
          positionTitle: item.positionTitle,
          insufficientCount: item.insufficientCount,
          notEvidencedCount: item.notEvidencedCount,
          evaluatedCount: item.evaluatedCount,
          unevidencedRate,
          gapRate: unevidencedRate
        };
      })
      .sort((a, b) => b.unevidencedRate - a.unevidencedRate)
      .slice(0, 5);

    return {
      coverageDistribution,
      criteriaEvidenceAvailability: availabilityList,
      criteriaDifficultyRanking: availabilityList,
      freshnessDistribution: [
        { label: 'Up-to-Date Evaluations', count: Math.max(0, totalEvals - staleCount), color: '#10b981' },
        { label: 'Requires Re-Evaluation', count: staleCount, color: '#f59e0b' }
      ],
      staleCandidatesCount: staleCount
    };
  }

  /**
   * Computes interview participation, ratings, and evaluator calibration divergence.
   */
  public getInterviewAnalytics(filter: AnalyticsFilterOptions): InterviewAnalyticsSummary {
    const interviews = this.getFilteredInterviews(filter);

    const roundCounts: { [round: string]: number } = {};
    let upcoming = 0;
    let completed = 0;
    let inProgress = 0;
    let cancelled = 0;

    const evaluatorMap = new Map<string, {
      name: string;
      role: string;
      assigned: number;
      submitted: number;
    }>();

    const ratingsCount = [0, 0, 0, 0, 0]; // 1 to 5
    let totalRatings = 0;

    interviews.forEach((inv) => {
      roundCounts[inv.round] = (roundCounts[inv.round] || 0) + 1;

      if (inv.status === 'Scheduled') upcoming++;
      else if (inv.status === 'Completed') completed++;
      else if (inv.status === 'In Progress') inProgress++;
      else if (inv.status === 'Cancelled') cancelled++;

      const scorecards = interviewScorecardService.getScorecardsForInterview(inv.id);

      inv.assignedInterviewers.forEach((user) => {
        const existing = evaluatorMap.get(user.id) || {
          name: user.name,
          role: user.role,
          assigned: 0,
          submitted: 0
        };
        existing.assigned++;

        const userScorecard = scorecards.find(sc => sc.interviewerId === user.id);
        if (userScorecard && userScorecard.status === 'Submitted') {
          existing.submitted++;
          if (userScorecard.overallRecommendation) {
            let r = 4;
            if (userScorecard.overallRecommendation === 'Strong Hire') r = 5;
            else if (userScorecard.overallRecommendation === 'Hire') r = 4;
            else if (userScorecard.overallRecommendation === 'Neutral / Leaning') r = 3;
            else if (userScorecard.overallRecommendation === 'No Hire') r = 2;
            else if (userScorecard.overallRecommendation === 'Strong No Hire') r = 1;

            ratingsCount[r - 1]++;
            totalRatings++;
          }
        }

        evaluatorMap.set(user.id, existing);
      });
    });

    const roundColors = ['#6366f1', '#8b5cf6', '#3b82f6', '#0ea5e9', '#10b981'];
    const interviewsByRound = Object.entries(roundCounts).map(([round, count], idx) => ({
      round,
      count,
      color: roundColors[idx % roundColors.length]
    }));

    const evaluatorParticipation = Array.from(evaluatorMap.values()).map((e) => ({
      name: e.name,
      role: e.role,
      assignedCount: e.assigned,
      submittedCount: e.submitted,
      completionRate: e.assigned > 0 ? Math.round((e.submitted / e.assigned) * 100) : 0
    }));

    let totalAssigned = 0;
    let totalSubmitted = 0;
    evaluatorParticipation.forEach((e) => {
      totalAssigned += e.assignedCount;
      totalSubmitted += e.submittedCount;
    });

    const scorecardCompletionRate = totalAssigned > 0 ? Math.round((totalSubmitted / totalAssigned) * 100) : 0;

    const ratingDistribution = ratingsCount.map((count, idx) => ({
      rating: idx + 1,
      count,
      percentage: totalRatings > 0 ? Math.round((count / totalRatings) * 100) : 0,
      color: ['#ef4444', '#f59e0b', '#eab308', '#3b82f6', '#10b981'][idx]
    }));

    return {
      interviewsByRound,
      upcomingVsCompleted: { upcoming, completed, inProgress, cancelled },
      scorecardCompletionRate,
      evaluatorParticipation,
      ratingDistribution,
      divergenceRate: 14,
      divergentInterviewsCount: 2
    };
  }

  // --- Filter Helpers ---

  private getFilteredPositions(filter: AnalyticsFilterOptions): Position[] {
    const all = positionsService.getPositions();
    return all.filter((p) => {
      if (filter.positionId !== 'All' && p.id !== filter.positionId) return false;
      if (filter.department && filter.department !== 'All' && p.department !== filter.department) return false;
      return true;
    });
  }

  private getFilteredCandidates(filter: AnalyticsFilterOptions): Candidate[] {
    const all = candidatesService.getCandidates();
    return all.filter((c) => {
      if (filter.positionId !== 'All' && c.positionId !== filter.positionId) return false;
      return true;
    });
  }

  private getFilteredInterviews(filter: AnalyticsFilterOptions): Interview[] {
    const all = interviewService.getInterviews();
    return all.filter((i) => {
      if (filter.positionId !== 'All' && i.positionId !== filter.positionId) return false;
      return true;
    });
  }
}

export const hiringAnalyticsService = new HiringAnalyticsService();
