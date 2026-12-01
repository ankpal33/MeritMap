import {
  CopilotMessage,
  CopilotConversation,
  CopilotContextPayload,
  EvidenceReference
} from '../../types';
import { copilotContextService, ResolvedCopilotContext } from './copilotContextService';
import { copilotDemoProvider } from './copilotDemoProvider';
import { copilotHistoryService } from './copilotHistoryService';

export class CopilotService {
  /**
   * Sends a user prompt and generates a grounded response for the active context.
   */
  public async askCopilot(
    query: string,
    pathname: string
  ): Promise<CopilotMessage> {
    const context = copilotContextService.resolveContextFromPath(pathname);

    // 1. Record User Message
    copilotHistoryService.addMessageToActive({
      sender: 'user',
      content: query,
      contextType: context.contextType,
      contextId: context.candidate?.id || context.position?.id || context.interview?.id,
      contextTitle: context.contextTitle
    });

    // 2. Simulate short response latency
    await new Promise((resolve) => setTimeout(resolve, 350));

    // 3. Generate grounded answer
    const result = copilotDemoProvider.generateResponse(query, context);

    // 4. Record Copilot Response
    const responseMsg = copilotHistoryService.addMessageToActive({
      sender: 'copilot',
      content: result.content,
      contextType: context.contextType,
      contextId: context.candidate?.id || context.position?.id || context.interview?.id,
      contextTitle: context.contextTitle,
      evidenceReferences: result.evidenceReferences,
      limitations: result.limitations,
      suggestedNextActions: result.suggestedNextActions,
      suggestedFollowups: result.suggestedNextActions
    });

    return responseMsg;
  }

  public async sendMessage(
    conversationId: string,
    query: string,
    contextPayload: CopilotContextPayload
  ): Promise<CopilotMessage[]> {
    copilotHistoryService.setActiveConversationId(conversationId);

    const context: ResolvedCopilotContext = {
      contextType: contextPayload.scope || contextPayload.contextType || 'global',
      contextTitle: contextPayload.candidateName ? `Candidate: ${contextPayload.candidateName}` : contextPayload.positionTitle ? `Position: ${contextPayload.positionTitle}` : 'Enterprise Overview',
      candidate: null,
      position: null,
      interview: null,
      comparisonCandidates: [],
      suggestedPrompts: []
    };

    copilotHistoryService.addMessageToActive({
      sender: 'user',
      content: query,
      contextType: context.contextType,
      contextId: contextPayload.candidateId || contextPayload.positionId,
      contextTitle: context.contextTitle
    });

    await new Promise((resolve) => setTimeout(resolve, 350));

    const result = copilotDemoProvider.generateResponse(query, context);

    copilotHistoryService.addMessageToActive({
      sender: 'copilot',
      content: result.content,
      contextType: context.contextType,
      contextId: contextPayload.candidateId || contextPayload.positionId,
      contextTitle: context.contextTitle,
      evidenceReferences: result.evidenceReferences,
      limitations: result.limitations,
      suggestedNextActions: result.suggestedNextActions,
      suggestedFollowups: result.suggestedNextActions
    });

    return this.getActiveConversation().messages;
  }

  public getActiveConversation(): CopilotConversation {
    return copilotHistoryService.getActiveConversation();
  }

  public getOrCreateActiveConversation(ctx?: CopilotContextPayload): CopilotConversation {
    const active = copilotHistoryService.getActiveConversation();
    if (active) return active;
    return this.startNewConversation(ctx);
  }

  public startNewConversation(ctx?: CopilotContextPayload): CopilotConversation {
    const scope = ctx?.scope || ctx?.contextType || 'global';
    const title = ctx?.candidateName ? `Candidate: ${ctx.candidateName}` : ctx?.positionTitle ? `Position: ${ctx.positionTitle}` : 'Enterprise Workspace Overview';
    const newConv = copilotHistoryService.createConversation(scope, title, ctx?.candidateId || ctx?.positionId);
    newConv.context = ctx;
    return newConv;
  }

  public getConversations(): CopilotConversation[] {
    return copilotHistoryService.getConversations();
  }

  public createNewConversation(pathname: string): CopilotConversation {
    const context = copilotContextService.resolveContextFromPath(pathname);
    return copilotHistoryService.createConversation(
      context.contextType,
      context.contextTitle,
      context.candidate?.id || context.position?.id || context.interview?.id
    );
  }

  public submitMessageFeedback(convId: string, messageId: string, rating: 'positive' | 'negative'): void {
    copilotHistoryService.recordFeedback(messageId, rating === 'positive');
  }

  public recordFeedback(messageId: string, helpful: boolean): void {
    copilotHistoryService.recordFeedback(messageId, helpful);
  }

  public deleteConversation(id: string): void {
    copilotHistoryService.deleteConversation(id);
  }
}

export const copilotService = new CopilotService();
