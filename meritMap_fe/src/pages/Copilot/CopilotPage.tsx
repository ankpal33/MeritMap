import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  MessageSquare,
  Plus,
  Trash2,
  User,
  Briefcase,
  Layers,
  BookOpen,
  ChevronRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { CopilotChatView } from '../../components/copilot/CopilotChatView';
import { copilotService } from '../../services/copilot/copilotService';
import { copilotHistoryService } from '../../services/copilot/copilotHistoryService';
import { candidatesService } from '../../services/candidatesService';
import { positionsService } from '../../services/positionsService';
import {
  CopilotConversation,
  CopilotContextPayload,
  Candidate,
  Position
} from '../../types';

export const CopilotPage: React.FC = () => {
  const [conversations, setConversations] = useState<CopilotConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);

  // Selected Scope
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');
  const [selectedPositionId, setSelectedPositionId] = useState<string>('');

  const [activeContext, setActiveContext] = useState<CopilotContextPayload>({
    scope: 'global',
    contextType: 'global'
  });

  useEffect(() => {
    const candList = candidatesService.getCandidates();
    const posList = positionsService.getPositions();
    setCandidates(candList);
    setPositions(posList);

    const history = copilotHistoryService.getConversations();
    setConversations(history);

    if (history.length > 0) {
      setActiveConvId(history[0].id);
      setActiveContext(history[0].context || { scope: history[0].contextType, contextType: history[0].contextType });
    }
  }, []);

  const handleSelectConversation = (conv: CopilotConversation) => {
    setActiveConvId(conv.id);
    setActiveContext(conv.context || { scope: conv.contextType, contextType: conv.contextType });
  };

  const handleStartNewChat = () => {
    let ctx: CopilotContextPayload = { scope: 'global', contextType: 'global' };

    if (selectedCandidateId) {
      const cand = candidates.find(c => c.id === selectedCandidateId);
      if (cand) {
        ctx = {
          scope: 'candidate',
          contextType: 'candidate',
          candidateId: cand.id,
          candidateName: cand.fullName,
          positionId: cand.positionId
        };
      }
    } else if (selectedPositionId) {
      const pos = positions.find(p => p.id === selectedPositionId);
      if (pos) {
        ctx = {
          scope: 'position',
          contextType: 'position',
          positionId: pos.id,
          positionTitle: pos.title
        };
      }
    }

    const newConv = copilotService.startNewConversation(ctx);
    setConversations(copilotHistoryService.getConversations());
    setActiveConvId(newConv.id);
    setActiveContext(ctx);
  };

  const handleDeleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    copilotHistoryService.deleteConversation(id);
    const updated = copilotHistoryService.getConversations();
    setConversations(updated);
    if (activeConvId === id) {
      if (updated.length > 0) {
        setActiveConvId(updated[0].id);
        setActiveContext(updated[0].context || { scope: updated[0].contextType, contextType: updated[0].contextType });
      } else {
        handleStartNewChat();
      }
    }
  };

  const handleCandidateChange = (candId: string) => {
    setSelectedCandidateId(candId);
    setSelectedPositionId('');
    if (candId) {
      const cand = candidates.find(c => c.id === candId);
      if (cand) {
        const ctx: CopilotContextPayload = {
          scope: 'candidate',
          contextType: 'candidate',
          candidateId: cand.id,
          candidateName: cand.fullName,
          positionId: cand.positionId
        };
        const newConv = copilotService.startNewConversation(ctx);
        setConversations(copilotHistoryService.getConversations());
        setActiveConvId(newConv.id);
        setActiveContext(ctx);
      }
    } else {
      const ctx: CopilotContextPayload = { scope: 'global', contextType: 'global' };
      const newConv = copilotService.startNewConversation(ctx);
      setConversations(copilotHistoryService.getConversations());
      setActiveConvId(newConv.id);
      setActiveContext(ctx);
    }
  };

  const handlePositionChange = (posId: string) => {
    setSelectedPositionId(posId);
    setSelectedCandidateId('');
    if (posId) {
      const pos = positions.find(p => p.id === posId);
      if (pos) {
        const ctx: CopilotContextPayload = {
          scope: 'position',
          contextType: 'position',
          positionId: pos.id,
          positionTitle: pos.title
        };
        const newConv = copilotService.startNewConversation(ctx);
        setConversations(copilotHistoryService.getConversations());
        setActiveConvId(newConv.id);
        setActiveContext(ctx);
      }
    } else {
      const ctx: CopilotContextPayload = { scope: 'global', contextType: 'global' };
      const newConv = copilotService.startNewConversation(ctx);
      setConversations(copilotHistoryService.getConversations());
      setActiveConvId(newConv.id);
      setActiveContext(ctx);
    }
  };

  return (
    <div className="copilot-workspace-page">
      {/* Sidebar: History and Context Picker */}
      <aside className="copilot-workspace-sidebar">
        <div className="copilot-sidebar-header">
          <button className="button button-primary button-sm w-full" onClick={handleStartNewChat}>
            <Plus size={15} />
            <span>New Inquire Session</span>
          </button>
        </div>

        {/* Scope Context Selectors */}
        <div className="copilot-scope-picker">
          <div className="scope-label">Focus Scope</div>

          <div className="scope-select-wrap">
            <User size={13} color="#6366f1" />
            <select
              value={selectedCandidateId}
              onChange={e => handleCandidateChange(e.target.value)}
            >
              <option value="">Global (All Candidates)</option>
              {candidates.map(c => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="scope-select-wrap">
            <Briefcase size={13} color="#6366f1" />
            <select
              value={selectedPositionId}
              onChange={e => handlePositionChange(e.target.value)}
            >
              <option value="">All Job Roles</option>
              {positions.map(p => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Past Sessions List */}
        <div className="copilot-sessions-list">
          <div className="sessions-list-title">Recent Inquiries</div>
          {conversations.map(conv => (
            <div
              key={conv.id}
              className={`session-item ${conv.id === activeConvId ? 'active' : ''}`}
              onClick={() => handleSelectConversation(conv)}
            >
              <MessageSquare size={14} className="session-icon" />
              <div className="session-info">
                <span className="session-title">{conv.title}</span>
                <span className="session-time">
                  {new Date(conv.updatedAt).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric'
                  })}
                </span>
              </div>
              <button
                className="session-delete-btn"
                onClick={e => handleDeleteConversation(conv.id, e)}
                title="Delete session"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}

          {conversations.length === 0 && (
            <div className="no-sessions-text">No prior inquiry sessions recorded.</div>
          )}
        </div>

        {/* Security & Verification Note */}
        <div className="copilot-sidebar-footer">
          <div className="security-notice">
            <ShieldCheck size={14} color="#10b981" />
            <span>Grounded in explicit candidate dossier records and verified rubrics.</span>
          </div>
        </div>
      </aside>

      {/* Main Copilot Chat Area */}
      <main className="copilot-workspace-main">
        <CopilotChatView
          key={activeConvId || 'default'}
          initialContext={activeContext}
          compactMode={false}
        />
      </main>
    </div>
  );
};
