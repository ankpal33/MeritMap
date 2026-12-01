import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  X,
  ExternalLink
} from 'lucide-react';
import { CopilotChatView } from '../copilot/CopilotChatView';
import { copilotContextService } from '../../services/copilot/copilotContextService';

interface CopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CopilotDrawer: React.FC<CopilotDrawerProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const currentContext = copilotContextService.resolveCurrentContext(location.pathname);

  const handleOpenFullWorkspace = () => {
    onClose();
    navigate('/copilot');
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`copilot-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        className={`copilot-drawer ${isOpen ? 'open' : ''}`}
        aria-label="MeritMap AI Copilot"
      >
        {/* Drawer Header */}
        <div className="copilot-header">
          <div className="copilot-title-group">
            <div className="copilot-badge-icon">
              <Sparkles size={18} />
            </div>
            <div>
              <div className="copilot-title">MeritMap AI Copilot</div>
              <div className="copilot-subtitle">Evidence Intelligence Assistant</div>
            </div>
          </div>
          <div className="copilot-header-actions">
            <button
              type="button"
              className="copilot-expand-btn"
              onClick={handleOpenFullWorkspace}
              title="Open full Copilot workspace"
            >
              <ExternalLink size={15} />
            </button>
            <button
              type="button"
              className="copilot-close-btn"
              onClick={onClose}
              aria-label="Close Copilot Drawer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Drawer Chat Body */}
        <div className="copilot-drawer-chat-wrapper">
          <CopilotChatView
            initialContext={currentContext}
            compactMode={true}
            onClose={onClose}
          />
        </div>
      </aside>
    </>
  );
};
