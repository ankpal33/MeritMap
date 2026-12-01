import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  User,
  Bot,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
  ChevronRight,
  Info,
  CheckCircle2,
  FileText,
  MessageSquare,
  Award,
  Layers,
  Copy,
  Check
} from 'lucide-react';
import {
  CopilotMessage,
  CopilotContextPayload,
  EvidenceReference,
  EvidenceGapItem
} from '../../types';
import { copilotService } from '../../services/copilot/copilotService';
import { copilotContextService } from '../../services/copilot/copilotContextService';

interface CopilotChatViewProps {
  initialContext?: CopilotContextPayload;
  compactMode?: boolean;
  onNavigateToRecord?: (url: string) => void;
  onClose?: () => void;
}

export const CopilotChatView: React.FC<CopilotChatViewProps> = ({
  initialContext,
  compactMode = false,
  onNavigateToRecord,
  onClose
}) => {
  const [context, setContext] = useState<CopilotContextPayload>(
    initialContext || copilotContextService.resolveCurrentContext(window.location.pathname)
  );
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeCitation, setActiveCitation] = useState<EvidenceReference | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Initialize or load conversation on mount or context change
  useEffect(() => {
    const activeCtx = initialContext || copilotContextService.resolveCurrentContext(window.location.pathname);
    setContext(activeCtx);

    const activeConv = copilotService.getOrCreateActiveConversation(activeCtx);
    setMessages(activeConv.messages);
  }, [initialContext]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputValue.trim();
    if (!query || isLoading) return;

    setInputValue('');
    setIsLoading(true);

    try {
      const activeConv = copilotService.getOrCreateActiveConversation(context);
      const updatedMessages = await copilotService.sendMessage(activeConv.id, query, context);
      setMessages(updatedMessages);
    } catch (err) {
      console.error('Error sending message to Copilot:', err);
    } finally {
      setIsLoading(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetConversation = () => {
    const newConv = copilotService.startNewConversation(context);
    setMessages(newConv.messages);
    setActiveCitation(null);
  };

  const handleFeedback = (messageId: string, rating: 'positive' | 'negative') => {
    const activeConv = copilotService.getOrCreateActiveConversation(context);
    copilotService.submitMessageFeedback(activeConv.id, messageId, rating);
    setMessages(prev =>
      prev.map(m => (m.id === messageId ? { ...m, feedbackRating: rating } : m))
    );
  };

  const handleCopy = (messageId: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMessageId(messageId);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const getSourceIcon = (type: EvidenceReference['sourceType']) => {
    switch (type) {
      case 'resume':
        return <FileText size={14} className="text-blue-500" />;
      case 'candidate_portal':
        return <Award size={14} className="text-purple-500" />;
      case 'interview_scorecard':
      case 'interview_notes':
        return <MessageSquare size={14} className="text-emerald-500" />;
      case 'calibration_debrief':
        return <Layers size={14} className="text-amber-500" />;
      default:
        return <Info size={14} className="text-slate-500" />;
    }
  };

  return (
    <div className={`copilot-chat-container ${compactMode ? 'compact' : 'full'}`}>
      {/* Context banner */}
      <div className="copilot-context-header">
        <div className="copilot-context-info">
          <div className="copilot-scope-tag">
            <Sparkles size={13} />
            <span>Scope: {(context.scope || context.contextType || 'GLOBAL').toUpperCase()}</span>
          </div>
          {context.candidateName && (
            <span className="copilot-context-entity">
              Candidate: <strong>{context.candidateName}</strong>
            </span>
          )}
          {context.positionTitle && (
            <span className="copilot-context-entity">
              Role: <strong>{context.positionTitle}</strong>
            </span>
          )}
        </div>
        <div className="copilot-context-actions">
          <button
            className="copilot-reset-btn"
            onClick={handleResetConversation}
            title="Start new conversation"
          >
            <RotateCcw size={14} />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* Suggested quick prompt pills */}
      {context.suggestedQueries && context.suggestedQueries.length > 0 && messages.length <= 1 && (
        <div className="copilot-quick-prompts">
          <div className="copilot-prompts-label">Suggested Inquiries:</div>
          <div className="copilot-prompts-list">
            {context.suggestedQueries.map((prompt, idx) => (
              <button
                key={idx}
                className="copilot-prompt-pill"
                onClick={() => handleSendMessage(prompt)}
              >
                <span>{prompt}</span>
                <ChevronRight size={12} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="copilot-messages-area">
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`copilot-message-bubble ${
              msg.sender === 'user' ? 'message-user' : 'message-assistant'
            }`}
          >
            <div className="message-avatar">
              {msg.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>

            <div className="message-content-wrapper">
              <div className="message-sender-meta">
                <span className="message-sender-name">
                  {msg.sender === 'user' ? 'You' : 'MeritMap Copilot'}
                </span>
                <span className="message-time">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
                {msg.sender === 'assistant' && (
                  <span className="copilot-grounded-badge" title="Grounded in local application data">
                    <CheckCircle2 size={11} /> Grounded
                  </span>
                )}
              </div>

              {/* Message text with formatting */}
              <div className="message-text">
                {msg.content.split('\n\n').map((paragraph, pIdx) => {
                  // Check if header
                  if (paragraph.startsWith('### ') || paragraph.startsWith('## ')) {
                    const headingText = paragraph.replace(/^#+\s*/, '');
                    return (
                      <h4 key={pIdx} className="copilot-msg-heading">
                        {headingText}
                      </h4>
                    );
                  }
                  // Check for bullet list
                  if (paragraph.includes('\n- ') || paragraph.startsWith('- ')) {
                    const items = paragraph.split('\n- ').map(i => i.replace(/^- /, ''));
                    return (
                      <ul key={pIdx} className="copilot-msg-list">
                        {items.map((item, iIdx) => (
                          <li key={iIdx}>
                            {item.includes('**') ? (
                              <span
                                dangerouslySetInnerHTML={{
                                  __html: item.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                                }}
                              />
                            ) : (
                              item
                            )}
                          </li>
                        ))}
                      </ul>
                    );
                  }
                  // Regular paragraph with bolding
                  return (
                    <p
                      key={pIdx}
                      dangerouslySetInnerHTML={{
                        __html: paragraph.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                      }}
                    />
                  );
                })}
              </div>

              {/* Evidence References Citations */}
              {msg.evidenceReferences && msg.evidenceReferences.length > 0 && (
                <div className="copilot-evidence-citations">
                  <div className="citations-header">
                    <CheckCircle2 size={13} className="text-emerald-500" />
                    <span>Evidence Sources ({msg.evidenceReferences.length}):</span>
                  </div>
                  <div className="citations-chips">
                    {msg.evidenceReferences.map(ev => (
                      <button
                        key={ev.id}
                        className={`citation-chip ${ev.isVerified ? 'verified' : ''}`}
                        onClick={() => setActiveCitation(ev)}
                      >
                        {getSourceIcon(ev.sourceType)}
                        <span className="citation-title">{ev.sourceTitle || ev.criterionName || ev.snippet.slice(0, 24)}</span>
                        {ev.isVerified && <span className="verified-dot" title="Recruiter Verified" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggested Follow-ups */}
              {msg.suggestedFollowups && msg.suggestedFollowups.length > 0 && (
                <div className="copilot-followups-box">
                  <div className="followups-title">Next Questions:</div>
                  <div className="followups-buttons">
                    {msg.suggestedFollowups.map((q, qIdx) => (
                      <button
                        key={qIdx}
                        className="followup-btn"
                        onClick={() => handleSendMessage(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Message Footer Actions */}
              {msg.sender === 'assistant' && (
                <div className="message-footer-actions">
                  <button
                    className={`feedback-btn ${msg.feedbackRating === 'positive' ? 'active' : ''}`}
                    onClick={() => handleFeedback(msg.id, 'positive')}
                    title="Helpful response"
                  >
                    <ThumbsUp size={13} />
                  </button>
                  <button
                    className={`feedback-btn ${msg.feedbackRating === 'negative' ? 'active' : ''}`}
                    onClick={() => handleFeedback(msg.id, 'negative')}
                    title="Not helpful"
                  >
                    <ThumbsDown size={13} />
                  </button>
                  <button
                    className="copy-btn"
                    onClick={() => handleCopy(msg.id, msg.content)}
                    title="Copy message"
                  >
                    {copiedMessageId === msg.id ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="copilot-message-bubble message-assistant loading">
            <div className="message-avatar">
              <Bot size={16} />
            </div>
            <div className="message-content-wrapper">
              <div className="copilot-typing-indicator">
                <span className="dot" />
                <span className="dot" />
                <span className="dot" />
                <span className="typing-label">Analyzing criteria & local evidence...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Citation Popover Detail Modal/Card */}
      {activeCitation && (
        <div className="citation-modal-overlay" onClick={() => setActiveCitation(null)}>
          <div className="citation-modal-card" onClick={e => e.stopPropagation()}>
            <div className="citation-modal-header">
              <div className="citation-header-left">
                {getSourceIcon(activeCitation.sourceType)}
                <h4>{activeCitation.sourceTitle || activeCitation.criterionName || 'Evidence Reference'}</h4>
              </div>
              <button
                className="citation-close-btn"
                onClick={() => setActiveCitation(null)}
              >
                ✕
              </button>
            </div>
            <div className="citation-modal-body">
              <div className="citation-meta-row">
                <span className="citation-type-badge">
                  Type: {activeCitation.sourceType.replace('_', ' ')}
                </span>
                {activeCitation.isVerified ? (
                  <span className="citation-verified-tag">✓ Recruiter Verified</span>
                ) : (
                  <span className="citation-unverified-tag">Unverified Candidate Self-Report</span>
                )}
                {activeCitation.confidence && (
                  <span className="citation-conf-tag" title="Algorithmic parsing extraction precision against source record text">
                    Extraction Precision: {Math.round(activeCitation.confidence * 100)}%
                  </span>
                )}
              </div>
              <div className="citation-claim-box">
                <div className="claim-label">Associated Claim / Criteria:</div>
                <div className="claim-text">{activeCitation.claim || activeCitation.criterionName || activeCitation.snippet}</div>
              </div>
              <div className="citation-excerpt-box">
                <div className="excerpt-label">Evidence Excerpt:</div>
                <blockquote className="excerpt-quote">
                  "{activeCitation.excerpt || activeCitation.snippet}"
                </blockquote>
                <div style={{ fontSize: '0.7rem', color: 'var(--color-slate-400)', marginTop: '0.375rem' }}>
                  * Extraction precision reflects text parsing accuracy from candidate materials, not an assessment of underlying candidate competence.
                </div>
              </div>
            </div>
            <div className="citation-modal-footer">
              <button
                className="citation-dismiss-btn"
                onClick={() => setActiveCitation(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Input Form */}
      <div className="copilot-input-area">
        <div className="copilot-input-container">
          <textarea
            ref={textareaRef}
            className="copilot-textarea"
            rows={1}
            placeholder={
              context.candidateName
                ? `Ask about ${context.candidateName}'s scorecards, strengths, or gaps...`
                : 'Ask anything about your candidates, positions, or hiring pipeline...'
            }
            value={inputValue}
            onChange={e => {
              setInputValue(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
            }}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
          />
          <button
            className="copilot-send-btn"
            onClick={() => handleSendMessage()}
            disabled={!inputValue.trim() || isLoading}
            title="Send query"
          >
            <Send size={15} />
          </button>
        </div>
        <div className="copilot-disclaimer-text">
          Grounded strictly in local candidate scorecards, resumes, and rubric assessments. No PII is sent to external services.
        </div>
      </div>
    </div>
  );
};
