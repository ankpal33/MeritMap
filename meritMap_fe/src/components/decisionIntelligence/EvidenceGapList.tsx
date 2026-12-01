import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Filter,
  ArrowRight,
  ExternalLink,
  Sparkles,
  User
} from 'lucide-react';
import { EvidenceGapItem } from '../../types';
import { evidenceGapService } from '../../services/decisionIntelligence/evidenceGapService';

interface EvidenceGapListProps {
  gaps: EvidenceGapItem[];
  onStatusChange?: () => void;
}

export const EvidenceGapList: React.FC<EvidenceGapListProps> = ({
  gaps,
  onStatusChange
}) => {
  const navigate = useNavigate();
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredGaps = gaps.filter(gap => {
    if (selectedSeverity !== 'all' && gap.severity !== selectedSeverity) return false;
    if (selectedCategory !== 'all' && gap.category !== selectedCategory) return false;
    return true;
  });

  const handleStatusUpdate = (gapId: string, newStatus: EvidenceGapItem['status']) => {
    evidenceGapService.updateGapStatus(gapId, newStatus);
    if (onStatusChange) {
      onStatusChange();
    }
  };

  const getSeverityBadgeClass = (sev: EvidenceGapItem['severity']) => {
    switch (sev) {
      case 'high':
        return 'high';
      case 'medium':
        return 'medium';
      case 'low':
        return 'low';
      default:
        return 'low';
    }
  };

  const formatCategory = (cat: EvidenceGapItem['category']) => {
    switch (cat) {
      case 'unassessed_criteria':
        return 'Unassessed Criteria';
      case 'insufficient_evidence':
        return 'Sparse Documentation';
      case 'unverified_claim':
        return 'Self-Report Unverified';
      case 'divergent_evaluations':
        return 'Panel Divergence';
      case 'contradictory_signal':
        return 'Contradictory Signal';
      default:
        return cat;
    }
  };

  return (
    <div className="evidence-gaps-container">
      {/* Filters and Counters */}
      <div className="evidence-gaps-header">
        <div className="evidence-gaps-filter-pills">
          <span style={{ fontSize: 'var(--font-xs)', fontWeight: 600, color: 'var(--color-slate-500)', textTransform: 'uppercase' }}>
            Severity:
          </span>
          <button
            className={`gap-filter-pill ${selectedSeverity === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedSeverity('all')}
          >
            All Gaps ({gaps.length})
          </button>
          <button
            className={`gap-filter-pill ${selectedSeverity === 'high' ? 'active' : ''}`}
            onClick={() => setSelectedSeverity('high')}
          >
            High Severity ({gaps.filter(g => g.severity === 'high').length})
          </button>
          <button
            className={`gap-filter-pill ${selectedSeverity === 'medium' ? 'active' : ''}`}
            onClick={() => setSelectedSeverity('medium')}
          >
            Medium ({gaps.filter(g => g.severity === 'medium').length})
          </button>
          <button
            className={`gap-filter-pill ${selectedSeverity === 'low' ? 'active' : ''}`}
            onClick={() => setSelectedSeverity('low')}
          >
            Low ({gaps.filter(g => g.severity === 'low').length})
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <select
            className="analytics-filter-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="all">All Gap Categories</option>
            <option value="unassessed_criteria">Unassessed Criteria</option>
            <option value="insufficient_evidence">Sparse Documentation</option>
            <option value="unverified_claim">Self-Report Unverified</option>
            <option value="divergent_evaluations">Panel Divergence</option>
          </select>
        </div>
      </div>

      {/* List of Gaps */}
      <div className="gap-card-list">
        {filteredGaps.map(gap => (
          <div key={gap.id} className={`gap-card severity-${gap.severity}`}>
            <div className="gap-card-top">
              <div className="gap-candidate-info">
                <User size={15} color="#6366f1" />
                <span className="gap-candidate-name">{gap.candidateName}</span>
                <span className="gap-position-name">• {gap.positionTitle}</span>
              </div>
              <div className="gap-badges">
                <span className="gap-type-badge">
                  {formatCategory(gap.category)}
                </span>
                <span className={`gap-severity-badge ${getSeverityBadgeClass(gap.severity)}`}>
                  {gap.severity}
                </span>
              </div>
            </div>

            <div className="gap-card-body">
              <h4 className="gap-title">{gap.title}</h4>
              <p className="gap-description">{gap.description}</p>
              
              <div className="gap-recommendation">
                <Sparkles size={14} className="text-indigo-600" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Recommended Resolution: </strong>
                  {gap.recommendation}
                </div>
              </div>
            </div>

            <div className="gap-card-actions">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-slate-500)' }}>Status:</span>
                <select
                  className="gap-status-select"
                  value={gap.status}
                  onChange={(e) => handleStatusUpdate(gap.id, e.target.value as EvidenceGapItem['status'])}
                >
                  <option value="open">Open</option>
                  <option value="in_review">In Review</option>
                  <option value="addressed">Addressed</option>
                  <option value="dismissed">Dismissed (Waived)</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  className="button button-outline button-sm"
                  onClick={() => navigate(`/candidates/${gap.candidateId}`)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                >
                  <span>Candidate Dossier</span>
                  <ExternalLink size={12} />
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredGaps.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-slate-200)' }}>
            <CheckCircle2 size={32} className="text-emerald-500" style={{ margin: '0 auto 0.75rem' }} />
            <h4 style={{ margin: '0 0 0.25rem', color: 'var(--color-slate-900)' }}>No Evidence Gaps Found</h4>
            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-slate-500)' }}>
              All rubric criteria have sufficient verifiable proof or matches your filter criteria.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
