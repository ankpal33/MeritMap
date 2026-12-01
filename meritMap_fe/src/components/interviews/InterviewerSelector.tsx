import React from 'react';
import { UserCheck, Shield, Sparkles } from 'lucide-react';
import { AssignedInterviewer, DEMO_INTERVIEWERS } from '../../types';

interface InterviewerSelectorProps {
  currentInterviewer: AssignedInterviewer;
  availableInterviewers?: AssignedInterviewer[];
  onSelectInterviewer: (interviewer: AssignedInterviewer) => void;
}

export const InterviewerSelector: React.FC<InterviewerSelectorProps> = ({
  currentInterviewer,
  availableInterviewers = DEMO_INTERVIEWERS,
  onSelectInterviewer
}) => {
  return (
    <div className="interviewer-selector-card">
      <div className="selector-header">
        <div className="selector-title-wrap">
          <UserCheck size={16} color="#6366f1" />
          <span className="selector-title">Simulated Evaluator Persona</span>
        </div>
        <span className="demo-mode-tag">Demo Mode Role Simulation</span>
      </div>

      <div className="selector-body">
        <div className="current-interviewer-avatar">
          <img
            src={currentInterviewer.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'}
            alt={currentInterviewer.name}
            className="avatar-img"
          />
        </div>

        <div className="current-interviewer-details">
          <div className="interviewer-name-row">
            <strong>{currentInterviewer.name}</strong>
            <span className="interviewer-email">({currentInterviewer.email})</span>
          </div>
          <div className="interviewer-role">{currentInterviewer.role}</div>
          {currentInterviewer.responsibility && (
            <div className="interviewer-resp">Focus: {currentInterviewer.responsibility}</div>
          )}
        </div>

        <div className="switch-interviewer-dropdown">
          <label className="switch-label">Switch Persona:</label>
          <select
            className="form-select select-sm"
            value={currentInterviewer.id}
            onChange={(e) => {
              const selected = availableInterviewers.find((inv) => inv.id === e.target.value);
              if (selected) onSelectInterviewer(selected);
            }}
          >
            {availableInterviewers.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.name} — {inv.role}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
