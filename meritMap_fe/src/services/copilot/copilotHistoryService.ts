import { CopilotConversation, CopilotMessage, CopilotContextType } from '../../types';
import { registerHiringStateResetter } from '../hiringStateRegistry';

const COPILOT_STORAGE_KEY = 'meritmap_copilot_conversations_v7';

const INITIAL_CONVERSATION: CopilotConversation = {
  id: 'conv_default_01',
  title: 'Welcome to MeritMap Copilot',
  contextType: 'global',
  contextTitle: 'Enterprise Workspace Overview',
  messages: [
    {
      id: 'msg_init_01',
      sender: 'copilot',
      content: "Hello! I'm your **MeritMap Copilot**. I analyze candidate evidence, position rubrics, and interview signals with complete objectivity.\n\nAsk me anything about candidates, evaluation criteria, interview scorecards, or pipeline health.",
      timestamp: new Date().toISOString(),
      contextType: 'global',
      limitations: ['Demo AI operating in client-side simulation mode.'],
      suggestedNextActions: [
        'Ask about a candidate (e.g. David Kim or Amara Okafor)',
        'Summarize open positions and weighted rubrics',
        'Check pending interview scorecards'
      ]
    }
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

class CopilotHistoryService {
  private conversations: Map<string, CopilotConversation> = new Map();
  private activeConversationId: string = 'conv_default_01';
  /** Phase 0: once memory is cleared, persistence is suspended so stored data is never overwritten. */
  private memoryCleared = false;

  constructor() {
    this.loadFromStorage();
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Drops in-memory state only. Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.conversations.clear();
    this.activeConversationId = '';
    this.memoryCleared = true;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(COPILOT_STORAGE_KEY);
      if (stored) {
        const parsed: CopilotConversation[] = JSON.parse(stored);
        parsed.forEach((c) => this.conversations.set(c.id, c));
        if (parsed.length > 0) {
          this.activeConversationId = parsed[0].id;
        }
      } else {
        this.conversations.set(INITIAL_CONVERSATION.id, INITIAL_CONVERSATION);
        this.activeConversationId = INITIAL_CONVERSATION.id;
        this.saveToStorage();
      }
    } catch (e) {
      console.error('Failed to load copilot conversations:', e);
      this.conversations.set(INITIAL_CONVERSATION.id, INITIAL_CONVERSATION);
    }
  }

  private saveToStorage(): void {
    if (this.memoryCleared) return;
    try {
      const array = Array.from(this.conversations.values());
      localStorage.setItem(COPILOT_STORAGE_KEY, JSON.stringify(array));
    } catch (e) {
      console.error('Failed to save copilot conversations:', e);
    }
  }

  public getConversations(): CopilotConversation[] {
    return Array.from(this.conversations.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  public getActiveConversation(): CopilotConversation {
    const existing = this.conversations.get(this.activeConversationId);
    if (existing) return existing;

    const list = this.getConversations();
    if (list.length > 0) {
      this.activeConversationId = list[0].id;
      return list[0];
    }

    return this.createConversation('global', 'Enterprise Workspace Overview');
  }

  public setActiveConversationId(id: string): void {
    if (this.conversations.has(id)) {
      this.activeConversationId = id;
    }
  }

  public createConversation(
    contextType: CopilotContextType = 'global',
    contextTitle: string = 'Enterprise Workspace Overview',
    contextId?: string
  ): CopilotConversation {
    const now = new Date().toISOString();
    const id = `conv_${Date.now()}`;
    const newConv: CopilotConversation = {
      id,
      title: contextTitle,
      contextType,
      contextId,
      contextTitle,
      context: {
        scope: contextType,
        contextType,
        contextId,
        candidateName: contextType === 'candidate' ? contextTitle.replace('Candidate: ', '') : undefined,
        positionTitle: contextType === 'position' ? contextTitle.replace('Position: ', '') : undefined
      },
      messages: [
        {
          id: `msg_${Date.now()}`,
          sender: 'copilot',
          content: `Initialized conversation with **${contextTitle}** context. How can I assist with this evaluation?`,
          timestamp: now,
          contextType,
          contextId,
          contextTitle
        }
      ],
      createdAt: now,
      updatedAt: now
    };

    this.conversations.set(id, newConv);
    this.activeConversationId = id;
    this.saveToStorage();
    return newConv;
  }

  public deleteConversation(id: string): void {
    this.conversations.delete(id);
    if (this.activeConversationId === id) {
      const remaining = Array.from(this.conversations.keys());
      this.activeConversationId = remaining.length > 0 ? remaining[0] : '';
    }
    this.saveToStorage();
  }

  public addMessageToActive(messageData: Omit<CopilotMessage, 'id' | 'timestamp'>): CopilotMessage {
    const active = this.getActiveConversation();
    const now = new Date().toISOString();
    const newMsg: CopilotMessage = {
      ...messageData,
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: now
    };

    active.messages.push(newMsg);
    active.updatedAt = now;
    if (active.messages.length === 2 && newMsg.sender === 'user') {
      active.title = newMsg.content.slice(0, 36) + (newMsg.content.length > 36 ? '...' : '');
    }

    this.conversations.set(active.id, active);
    this.saveToStorage();
    return newMsg;
  }

  public recordFeedback(messageId: string, helpful: boolean): void {
    for (const conv of Array.from(this.conversations.values())) {
      const msg = conv.messages.find((m) => m.id === messageId);
      if (msg) {
        msg.userFeedback = helpful ? 'helpful' : 'unhelpful';
        msg.feedbackRating = helpful ? 'positive' : 'negative';
        this.saveToStorage();
        break;
      }
    }
  }
}

export const copilotHistoryService = new CopilotHistoryService();
