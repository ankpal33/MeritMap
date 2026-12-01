import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  Award,
  ArrowRight,
  TrendingUp,
  UserCheck,
  Clock,
  Sparkles
} from 'lucide-react';
import { RecruiterDecisionPrepPacket, RecruiterDecisionRecord } from '../../types';
import { recruiterDecisionService } from '../../services/decisionIntelligence/recruiterDecisionService';

interface RecruiterDecisionModalProps {
  candidateId: string;
  onClose: () => void;
  onDecisionSaved?: (decision: RecruiterDecisionRecord) => void;
}

export const RecruiterDecisionModal: React.FC<RecruiterDecisionModalProps> = ({
  candidateId,
  onClose,
  onDecisionSaved
}) => {
  const [packet, setPacket] = useState<RecruiterDecisionPrepPacket | null>(null);
  const [selectedOutcome, setSelectedOutcome] = useState<
    'advance_to_next_stage' | 'extend_offer' | 'hold_for_comparison' | 'reject'
  >('advance_to_next_stage');
  const [notes, setNotes] = useState('');
  const [leveling, setLeveling] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const data = recruiterDecisionService.generateDecisionPrepPacket(candidateId);
    setPacket(data);

    // If an existing decision exists, pre-fill
    const existing = recruiterDecisionService.getDecisionForCandidate(candidateId);
    if (existing) {
      if (existing.decisionOutcome) {
        setSelectedOutcome(existing.decisionOutcome as any);
      }
      setNotes(existing.rationaleNotes || existing.decisionNotes || '');
      setLeveling(existing.levelingNotes || '');
    }
  }, [candidateId]);

  if (!packet) {
    return null;
  }

  const handleSave = () => {
    setIsSubmitting(true);
    const newRecord: RecruiterDecisionRecord = {
      id: `dec_${Date.now()}`,
      candidateId: packet.candidateId,
      candidateName: packet.candidateName,
      positionId: packet.positionId,
      positionTitle: packet.positionTitle,
      decisionOutcome: selectedOutcome,
      confidenceScore: packet.overallReadinessScore,
      readinessState: packet.readinessStatus,
      rationaleNotes: notes.trim() || 'Decision logged based on rubric calibration and interview evaluation evidence.',
      levelingNotes: leveling.trim() || undefined,
      decidedBy: 'Alex Morgan (Hiring Lead)',
      decidedAt: new Date().toISOString(),
      addressedGapsCount: packet.missingEvidenceCriteria.length
    };

    recruiterDecisionService.saveDecisionRecord(newRecord);
    setIsSubmitting(false);

    if (onDecisionSaved) {
      onDecisionSaved(newRecord);
    }
    onClose();
  };

  const getStatusClass = (status: RecruiterDecisionPrepPacket['readinessStatus']) => {
    switch (status) {
      case 'ready_for_decision':
        return 'ready';
      case 'caution_gaps_exist':
        return 'caution';
      case 'insufficient_evidence':
        return 'incomplete';
      default:
        return 'caution';
    }
  };

  const formatStatus = (status: RecruiterDecisionPrepPacket['readinessStatus']) => {
    switch (status) {
      case 'ready_for_decision':
        return 'Ready For Decision';
      case 'caution_gaps_exist':
        return 'Caution: Open Gaps';
      case 'insufficient_evidence':
        return 'Insufficient Evidence';
      default:
        return status;
    }
  };

  return (
    <div className="decision-modal-overlay" onClick={onClose}>
      <div className="decision-modal-content" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="decision-modal-header">
          <div>
            <h2>Recruiter Decision Preparation</h2>
            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-slate-500)' }}>
              Candidate: <strong>{packet.candidateName}</strong> • {packet.positionTitle}
            </p>
          </div>
          <button className="citation-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="decision-modal-body">
          {/* Readiness Score Gauge */}
          <div className="readiness-gauge-box">
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-slate-500)', textTransform: 'uppercase' }}>
                Hiring Evidence Readiness
              </div>
              <div className="readiness-score-display">
                <span className="readiness-number">{packet.overallReadinessScore}%</span>
                <span className={`readiness-status-tag ${getStatusClass(packet.readinessStatus)}`}>
                  {formatStatus(packet.readinessStatus)}
                </span>
              </div>
            </div>

            <div style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--color-slate-600)' }}>
              <div>Scorecard Coverage: <strong>{packet.scorecardCoverage}%</strong></div>
              <div>Criteria Assessed: <strong>{packet.evaluatedCriteriaCount}</strong></div>
              <div>Open Evidence Gaps: <strong>{packet.openGapsCount}</strong></div>
            </div>
          </div>

          {/* AI Recommendation Box */}
          <div style={{ padding: '1rem', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.375rem' }}>
              <Sparkles size={16} className="text-indigo-600" />
              <strong style={{ fontSize: '0.875rem', color: '#4338ca' }}>Copilot Consensus Summary</strong>
            </div>
            <p style={{ margin: 0, fontSize: '0.875rem', color: '#3730a3', lineHeight: 1.5 }}>
              {packet.recommendedAction}
            </p>
          </div>

          {/* Checklist: Missing Criteria / Gaps */}
          <div>
            <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-slate-900)' }}>
              Evidence Checklist & Gaps
            </h4>
            <div className="decision-checklist">
              {packet.missingEvidenceCriteria.length > 0 ? (
                packet.missingEvidenceCriteria.map((item, idx) => (
                  <div key={idx} className="decision-checklist-item missing">
                    <AlertCircle size={15} color="#dc2626" style={{ flexShrink: 0 }} />
                    <span style={{ color: '#991b1b', fontWeight: 500 }}>{item}</span>
                  </div>
                ))
              ) : (
                <div className="decision-checklist-item passed">
                  <CheckCircle2 size={15} color="#16a34a" style={{ flexShrink: 0 }} />
                  <span style={{ color: '#15803d', fontWeight: 500 }}>
                    All rubric criteria have verifiable evidence sources and submitted scorecards.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Decision Outcome Selection */}
          <div className="decision-selection-group">
            <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-slate-900)' }}>
              Select Hiring Outcome
            </h4>
            <div className="decision-options-grid">
              <button
                type="button"
                className={`decision-option-btn ${
                  selectedOutcome === 'advance_to_next_stage' ? 'selected-advance' : ''
                }`}
                onClick={() => setSelectedOutcome('advance_to_next_stage')}
              >
                <TrendingUp size={16} />
                <span>Advance Stage</span>
              </button>

              <button
                type="button"
                className={`decision-option-btn ${
                  selectedOutcome === 'extend_offer' ? 'selected-offer' : ''
                }`}
                onClick={() => setSelectedOutcome('extend_offer')}
              >
                <Award size={16} />
                <span>Extend Offer</span>
              </button>

              <button
                type="button"
                className={`decision-option-btn ${
                  selectedOutcome === 'hold_for_comparison' ? 'selected-hold' : ''
                }`}
                onClick={() => setSelectedOutcome('hold_for_comparison')}
              >
                <Clock size={16} />
                <span>Hold / Pool</span>
              </button>

              <button
                type="button"
                className={`decision-option-btn ${
                  selectedOutcome === 'reject' ? 'selected-reject' : ''
                }`}
                onClick={() => setSelectedOutcome('reject')}
              >
                <X size={16} />
                <span>Decline Candidate</span>
              </button>
            </div>
          </div>

          {/* Decision Notes & Leveling */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-slate-700)', marginBottom: '0.25rem' }}>
                Rationale & Calibration Notes:
              </label>
              <textarea
                className="input"
                style={{ width: '100%', minHeight: '70px', fontSize: '0.875rem' }}
                placeholder="Document justification, key strengths observed, or rationale for outcome..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-slate-700)', marginBottom: '0.25rem' }}>
                Leveling & Compensation Target (Optional):
              </label>
              <input
                type="text"
                className="input"
                style={{ width: '100%', fontSize: '0.875rem' }}
                placeholder="e.g. Senior IC (L5) / $175,000 - $185,000"
                value={leveling}
                onChange={e => setLeveling(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="decision-modal-footer">
          <button className="button button-outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </button>
          <button className="button button-primary" onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? 'Saving Decision...' : 'Record Final Decision'}
          </button>
        </div>
      </div>
    </div>
  );
};
