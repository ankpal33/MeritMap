import {
  InterviewQuestion,
  QuestionCategory,
  Position,
  Candidate,
  EvaluationCriterion,
  InterviewRound
} from '../../types';

export class InterviewQuestionService {
  /**
   * Generates structured interview questions deterministically based on position evaluation criteria,
   * candidate background, and interview round.
   */
  public generateKitQuestions(
    position: Position,
    candidate: Candidate,
    round: InterviewRound
  ): InterviewQuestion[] {
    const criteria: EvaluationCriterion[] = position.evaluationCriteria || [];
    const questions: InterviewQuestion[] = [];

    // Filter relevant criteria based on round
    let relevantCriteria = criteria;
    if (round === 'Screening') {
      relevantCriteria = criteria.slice(0, 2);
    } else if (round === 'System Design') {
      const sysCrit = criteria.filter(
        (c) =>
          c.name.toLowerCase().includes('design') ||
          c.name.toLowerCase().includes('architecture') ||
          c.name.toLowerCase().includes('scale') ||
          c.name.toLowerCase().includes('distributed')
      );
      relevantCriteria = sysCrit.length > 0 ? sysCrit : criteria.slice(0, 2);
    } else if (round === 'Managerial Interview' || round === 'Cultural and Collaboration Discussion') {
      const leadCrit = criteria.filter(
        (c) =>
          c.name.toLowerCase().includes('lead') ||
          c.name.toLowerCase().includes('mentor') ||
          c.name.toLowerCase().includes('collab') ||
          c.name.toLowerCase().includes('manage')
      );
      relevantCriteria = leadCrit.length > 0 ? leadCrit : criteria.slice(0, 2);
    }

    if (relevantCriteria.length === 0) {
      relevantCriteria = criteria;
    }

    relevantCriteria.forEach((crit, index) => {
      const q = this.buildQuestionForCriterion(crit, candidate, round, index + 1);
      questions.push(q);
    });

    // If fewer than 2 questions, add a practical experience synthesis question
    if (questions.length < 2) {
      questions.push({
        id: `q_gen_synth_${Date.now()}`,
        questionText: `Can you walk through the most challenging production problem you resolved at ${candidate.currentCompany || 'your previous company'} and the trade-offs involved?`,
        criterionId: criteria[0]?.id,
        criterionName: criteria[0]?.name || 'Core Technical Execution',
        category: 'Practical experience',
        intendedCompetency: 'Real-world problem solving, root-cause diagnosis, and technical resilience',
        expectedEvidenceGuidance: 'Candidate should describe the initial alert/symptoms, isolation methodology, mitigation steps, and long-term architectural prevention.',
        followUpPrompts: [
          'What telemetry or monitoring did you establish to prevent recurrence?',
          'How did you communicate progress and status during the outage?'
        ],
        displayOrder: questions.length + 1,
        isGenerated: true
      });
    }

    return questions;
  }

  private buildQuestionForCriterion(
    crit: EvaluationCriterion,
    candidate: Candidate,
    round: InterviewRound,
    displayOrder: number
  ): InterviewQuestion {
    const cName = crit.name.toLowerCase();
    let category: QuestionCategory = 'Technical knowledge';
    let questionText = '';
    let intendedCompetency = '';
    let expectedGuidance = crit.evidenceGuidance || 'Look for depth of hands-on experience, concrete examples, and trade-off evaluation.';
    let followUps: string[] = [];

    if (cName.includes('system') || cName.includes('architecture') || cName.includes('distributed')) {
      category = 'System design';
      intendedCompetency = 'High-level system design, fault tolerance, state partitioning, and trade-offs';
      questionText = `How would you architect a fault-tolerant solution for "${crit.name}" that gracefully handles unexpected network partitions and high peak throughput?`;
      followUps = [
        'How do you measure and optimize p99 latency in this design?',
        'What data consistency trade-offs are you making and why?'
      ];
    } else if (cName.includes('design system') || cName.includes('ui') || cName.includes('frontend')) {
      category = 'Practical experience';
      intendedCompetency = 'Component ergonomics, state management, web performance, and accessibility';
      questionText = `Regarding "${crit.name}": Can you describe how you structured components or tokens across engineering squads while preventing breaking changes?`;
      followUps = [
        'How do you ensure accessibility (WAI-ARIA) compliance across team contributions?',
        'What strategy do you use for deprecating legacy component APIs?'
      ];
    } else if (cName.includes('mentor') || cName.includes('lead') || cName.includes('culture') || cName.includes('collab')) {
      category = 'Leadership';
      intendedCompetency = 'Technical mentorship, cross-functional collaboration, and high-trust team governance';
      questionText = `Regarding "${crit.name}": Can you share an example where you navigated differing architectural opinions or mentored an engineer who struggled with a key deliverable?`;
      followUps = [
        'How did you establish consensus without causing friction?',
        'What was the long-term impact on the team\'s velocity?'
      ];
    } else if (cName.includes('ai') || cName.includes('model') || cName.includes('reasoning') || cName.includes('ml')) {
      category = 'Technical knowledge';
      intendedCompetency = 'Algorithmic rigor, benchmark validation, and model alignment';
      questionText = `In the context of "${crit.name}": How do you design systematic evaluation suites to detect model hallucinations and performance drift over time?`;
      followUps = [
        'What metrics do you use for inter-rater agreement?',
        'How do you minimize latency overhead in real-time inference pipelines?'
      ];
    } else {
      category = 'Problem solving';
      intendedCompetency = `Mastery of ${crit.name} and structured analytical breakdown`;
      questionText = `Can you provide a concrete production example where you demonstrated high competency in "${crit.name}"? What constraints did you face and how did you measure success?`;
      followUps = [
        'What would you do differently if you had to build it again today?',
        'How did this impact business or engineering metrics?'
      ];
    }

    return {
      id: `q_gen_${crit.id || Date.now()}_${displayOrder}`,
      questionText,
      criterionId: crit.id,
      criterionName: crit.name,
      category,
      intendedCompetency,
      expectedEvidenceGuidance: expectedGuidance,
      followUpPrompts: followUps,
      displayOrder,
      isGenerated: true
    };
  }
}

export const interviewQuestionService = new InterviewQuestionService();
