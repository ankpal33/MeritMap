import React from 'react';
import { FileText, Award, AlertTriangle, Briefcase, CheckCircle2 } from 'lucide-react';
import { ExecutiveSummary } from '../../services/ai/aiTypes';

interface ExecutiveSummaryCardProps {
  summary: ExecutiveSummary;
  candidateName: string;
}

export const ExecutiveSummaryCard: React.FC<ExecutiveSummaryCardProps> = ({
  summary,
  candidateName
}) => {
  return (
    <div className="eval-section-card">
      <div className="eval-section-header">
        <div className="eval-section-title-wrap">
          <FileText size={18} className="eval-section-icon" />
          <h3 className="eval-section-title">Executive Evaluation Summary</h3>
        </div>
        <span className="eval-section-badge">Grounded CV Synthesis</span>
      </div>

      <div className="executive-summary-content">
        <p className="executive-overview-paragraph">{summary.overview}</p>

        <div className="executive-highlights-grid">
          {/* Key Competencies */}
          <div className="exec-highlight-box highlight-strengths">
            <div className="exec-box-title">
              <CheckCircle2 size={15} color="#10b981" />
              <span>Demonstrated Core Competencies</span>
            </div>
            <p className="exec-box-text">{summary.keyStrengthsSummary}</p>
          </div>

          {/* Project Highlights */}
          <div className="exec-highlight-box highlight-projects">
            <div className="exec-box-title">
              <Award size={15} color="#6366f1" />
              <span>Project & Impact Evidence</span>
            </div>
            <p className="exec-box-text">{summary.projectsHighlights}</p>
          </div>

          {/* Evidence Gaps */}
          <div className="exec-highlight-box highlight-gaps">
            <div className="exec-box-title">
              <AlertTriangle size={15} color="#f59e0b" />
              <span>Identified Information Gaps</span>
            </div>
            <p className="exec-box-text">{summary.evidenceGapsSummary}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
