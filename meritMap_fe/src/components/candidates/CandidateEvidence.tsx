import React, { useState } from 'react';
import {
  ShieldCheck,
  FileCheck2,
  AlertCircle,
  HelpCircle,
  Edit2,
  Check,
  Percent,
  Sparkles,
  Info
} from 'lucide-react';
import { CandidateEvidence, EvidenceStatus, Position } from '../../types';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface CandidateEvidenceProps {
  evidences: CandidateEvidence[];
  position?: Position;
  onUpdateEvidence: (evidenceId: string, updates: Partial<CandidateEvidence>) => void;
  isReadOnly?: boolean;
}

export const CandidateEvidenceView: React.FC<CandidateEvidenceProps> = ({
  evidences,
  position,
  onUpdateEvidence,
  isReadOnly = false
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<EvidenceStatus>('Needs Human Review');

  const getEvidenceBadge = (status: EvidenceStatus) => {
    switch (status) {
      case 'Evidence Found':
        return <Badge variant="success" dot>Evidence Found</Badge>;
      case 'Partial Evidence':
        return <Badge variant="warning" dot>Partial Evidence</Badge>;
      case 'Not Found':
        return <Badge variant="danger" dot>Not Found</Badge>;
      case 'Needs Human Review':
      default:
        return <Badge variant="info" dot>Needs Human Review</Badge>;
    }
  };

  const handleStartEdit = (ev: CandidateEvidence) => {
    setEditingId(ev.id);
    setEditNotes(ev.recruiterNotes || '');
    setEditStatus(ev.evidenceStatus);
  };

  const handleSaveEdit = (evId: string) => {
    onUpdateEvidence(evId, {
      evidenceStatus: editStatus,
      recruiterNotes: editNotes.trim()
    });
    setEditingId(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Notice Banner */}
      <div
        style={{
          padding: '1rem 1.25rem',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          display: 'flex',
          gap: '0.875rem',
          alignItems: 'flex-start'
        }}
      >
        <Info size={20} color="#6366f1" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div>
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>
            Transparent Position Requirement Mapping
          </div>
          <p style={{ fontSize: '12.5px', color: '#475569', marginTop: '2px', lineHeight: 1.5 }}>
            Preliminary evidence matching analyzes extracted CV text against the configured position evaluation framework. Proficiency is determined by verified interviewer rubrics rather than uncalibrated keyword algorithms.
          </p>
        </div>
      </div>

      {/* Criteria Evidence Table / Cards */}
      <div className="card">
        <div className="card-header">
          <div className="card-title-group">
            <h3 className="card-title">Criteria Evaluation Evidence Mapping</h3>
            <p className="card-subtitle">
              Mapped against "{position?.title || 'Target Role'}" evaluation rubric
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {evidences.map((ev, idx) => {
            const isEditing = editingId === ev.id;

            return (
              <div
                key={ev.id || idx}
                style={{
                  padding: '1.25rem 1.5rem',
                  borderBottom: idx < evidences.length - 1 ? '1px solid #f1f5f9' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem'
                }}
              >
                {/* Header Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                      {ev.criterionName}
                    </h4>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#6366f1', background: '#eef2ff', padding: '1px 6px', borderRadius: '4px' }}>
                      {ev.criterionWeight}%
                    </span>
                    {ev.isMandatory && (
                      <Badge variant="danger" dot>Mandatory Gate</Badge>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    {getEvidenceBadge(ev.evidenceStatus)}

                    {!isReadOnly && !isEditing && (
                      <button
                        type="button"
                        className="criteria-btn-action"
                        onClick={() => handleStartEdit(ev)}
                        title="Calibrate Evidence"
                      >
                        <Edit2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Evidence Content */}
                <div style={{ background: '#fafbfc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.75rem 1rem', fontSize: '13px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                    <FileCheck2 size={15} color="#6366f1" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div style={{ flex: 1, color: '#334155', lineHeight: 1.5 }}>
                      <strong>Extracted Document Evidence:</strong> {ev.evidenceText}
                    </div>
                  </div>

                  {ev.relevantCandidateInfo && (
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', paddingLeft: '21px' }}>
                      <em>Details: {ev.relevantCandidateInfo}</em>
                    </div>
                  )}
                </div>

                {/* Recruiter Notes or Inline Editor */}
                {isEditing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.75rem', background: '#eef2ff', borderRadius: '8px', border: '1px solid #c7d2fe' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <label style={{ fontSize: '12px', fontWeight: 600, color: '#3730a3' }}>Evidence Status:</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as EvidenceStatus)}
                        className="form-select"
                        style={{ height: '30px', fontSize: '12px', width: 'auto' }}
                      >
                        <option value="Evidence Found">Evidence Found</option>
                        <option value="Partial Evidence">Partial Evidence</option>
                        <option value="Not Found">Not Found</option>
                        <option value="Needs Human Review">Needs Human Review</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      placeholder="Add recruiter observation / interview guidance note..."
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="form-input"
                      style={{ height: '32px', fontSize: '12px' }}
                    />

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                      <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                      <Button variant="primary" size="sm" icon={<Check size={13} />} onClick={() => handleSaveEdit(ev.id)}>
                        Save Evaluation
                      </Button>
                    </div>
                  </div>
                ) : (
                  ev.recruiterNotes && (
                    <div style={{ fontSize: '12px', color: '#065f46', background: '#ecfdf5', padding: '4px 10px', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                      <strong>Recruiter Note:</strong> {ev.recruiterNotes}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
