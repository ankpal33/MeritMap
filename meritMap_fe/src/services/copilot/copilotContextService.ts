import {
  CopilotContextType,
  CopilotContextPayload,
  Candidate,
  Position,
  Interview
} from '../../types';
import { candidatesService } from '../candidatesService';
import { positionsService } from '../positionsService';
import { interviewService } from '../interviews/interviewService';
import { aiEvaluationService } from '../ai/aiEvaluationService';

export interface ResolvedCopilotContext {
  contextType: CopilotContextType;
  contextTitle: string;
  candidate: Candidate | null;
  position: Position | null;
  interview: Interview | null;
  comparisonCandidates: Candidate[];
  suggestedPrompts: string[];
}

export class CopilotContextService {
  /**
   * Resolves active contextual payload and suggested prompts based on current location path.
   */
  public resolveContextFromPath(pathname: string): ResolvedCopilotContext {
    const candMatch = pathname.match(/^\/candidates\/([^/]+)/);
    const posMatch = pathname.match(/^\/positions\/([^/]+)/);
    const intMatch = pathname.match(/^\/interviews\/([^/]+)/);
    const isCompare = pathname.includes('/candidates/compare');
    const isAnalytics = pathname.includes('/analytics');

    if (isCompare) {
      const candidates = candidatesService.getCandidates();
      const firstTwo = candidates.slice(0, 2);
      return {
        contextType: 'comparison',
        contextTitle: 'Candidate Comparison Workspace',
        candidate: null,
        position: firstTwo[0] ? positionsService.getPositionById(firstTwo[0].positionId) || null : null,
        interview: null,
        comparisonCandidates: firstTwo,
        suggestedPrompts: [
          'Compare candidate qualifications and evidence depth against position criteria',
          'Which candidate has more verified hands-on architecture experience?',
          'Highlight key evaluation differences and strengths between these candidates'
        ]
      };
    }

    if (isAnalytics) {
      return {
        contextType: 'analytics',
        contextTitle: 'Hiring Analytics & Funnel Workspace',
        candidate: null,
        position: null,
        interview: null,
        comparisonCandidates: [],
        suggestedPrompts: [
          'Summarize hiring pipeline conversion bottlenecks across stages',
          'Which positions have the highest pending scorecard counts?',
          'Explain the criteria evaluation coverage trends across departments'
        ]
      };
    }

    if (candMatch && candMatch[1] && candMatch[1] !== 'new' && candMatch[1] !== 'compare') {
      const cand = candidatesService.getCandidateById(candMatch[1]);
      const pos = cand ? positionsService.getPositionById(cand.positionId) : null;
      return {
        contextType: 'candidate',
        contextTitle: cand ? `Candidate: ${cand.fullName}` : 'Candidate Profile',
        candidate: cand || null,
        position: pos || null,
        interview: null,
        comparisonCandidates: [],
        suggestedPrompts: cand
          ? [
              `Summarize key strengths and evidence for ${cand.fullName}`,
              `Identify criteria with sparse or unverified evidence for ${cand.fullName}`,
              `Generate targeted interview questions based on ${cand.fullName}'s CV`,
              `Review interview scorecards and panel ratings for ${cand.fullName}`
            ]
          : ['Select a candidate to view evidence evaluation']
      };
    }

    if (posMatch && posMatch[1] && posMatch[1] !== 'new') {
      const pos = positionsService.getPositionById(posMatch[1]);
      return {
        contextType: 'position',
        contextTitle: pos ? `Position: ${pos.title}` : 'Position Overview',
        candidate: null,
        position: pos || null,
        interview: null,
        comparisonCandidates: [],
        suggestedPrompts: pos
          ? [
              `List evaluation criteria and weights for ${pos.title}`,
              `Which criteria have the lowest candidate pass rates in ${pos.title}?`,
              `Summarize candidates currently interviewing for ${pos.title}`
            ]
          : ['Select a position to view criteria evaluation']
      };
    }

    if (intMatch && intMatch[1] && intMatch[1] !== 'new') {
      const interview = interviewService.getInterviewById(intMatch[1]);
      const cand = interview ? candidatesService.getCandidateById(interview.candidateId) : null;
      const pos = interview ? positionsService.getPositionById(interview.positionId) : null;
      return {
        contextType: 'interview',
        contextTitle: interview ? `Interview: ${interview.round} (${interview.candidateName})` : 'Interview Workspace',
        candidate: cand || null,
        position: pos || null,
        interview: interview || null,
        comparisonCandidates: [],
        suggestedPrompts: interview
          ? [
              `Summarize scorecard feedback submitted for ${interview.candidateName}`,
              `Did evaluators diverge on any criteria ratings in this interview?`,
              `Review calibration debrief consensus and recommended outcome`
            ]
          : ['Select an interview to analyze scorecards']
      };
    }

    // Default: Global Context
    return {
      contextType: 'global',
      contextTitle: 'Enterprise Workspace Overview',
      candidate: null,
      position: null,
      interview: null,
      comparisonCandidates: [],
      suggestedPrompts: [
        'Summarize active candidate pipelines and pending scorecards',
        'Which candidates are ready for hiring manager debriefs?',
        'Highlight open positions with evidence gaps or unverified claims',
        'How does MeritMap isolate job-relevant evidence from demographic factors?'
      ]
    };
  }

  public resolveCurrentContext(pathname: string): CopilotContextPayload {
    const resolved = this.resolveContextFromPath(pathname);
    return {
      scope: resolved.contextType,
      contextType: resolved.contextType,
      contextId: resolved.candidate?.id || resolved.position?.id || resolved.interview?.id,
      candidateId: resolved.candidate?.id,
      candidateName: resolved.candidate?.fullName,
      positionId: resolved.position?.id,
      positionTitle: resolved.position?.title,
      interviewId: resolved.interview?.id,
      comparisonCandidateIds: resolved.comparisonCandidates.map(c => c.id),
      suggestedQueries: resolved.suggestedPrompts
    };
  }
}

export const copilotContextService = new CopilotContextService();
