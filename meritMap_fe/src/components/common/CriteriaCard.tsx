import React, { useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Trash2,
  Edit2,
  Check,
  ShieldAlert,
  Percent,
  FileCheck2,
  Sparkles
} from 'lucide-react';
import { EvaluationCriterion } from '../../types';

interface CriteriaCardProps {
  criterion: EvaluationCriterion;
  index: number;
  totalCount: number;
  onUpdate: (updated: EvaluationCriterion) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isReadOnly?: boolean;
}

export const CriteriaCard: React.FC<CriteriaCardProps> = ({
  criterion,
  index,
  totalCount,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
  isReadOnly = false
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(criterion.name);
  const [editDesc, setEditDesc] = useState(criterion.description);
  const [editGuidance, setEditGuidance] = useState(criterion.evidenceGuidance);

  const handleSaveInline = () => {
    onUpdate({
      ...criterion,
      name: editName.trim() || criterion.name,
      description: editDesc.trim(),
      evidenceGuidance: editGuidance.trim()
    });
    setIsEditing(false);
  };

  const handleWeightChange = (newWeightStr: string) => {
    let parsed = parseInt(newWeightStr, 10);
    if (isNaN(parsed)) parsed = 0;
    parsed = Math.max(0, Math.min(100, parsed));
    onUpdate({
      ...criterion,
      weight: parsed
    });
  };

  const handleToggleMandatory = () => {
    onUpdate({
      ...criterion,
      mandatory: !criterion.mandatory
    });
  };

  return (
    <div className={`criteria-card ${criterion.mandatory ? 'is-mandatory' : ''}`}>
      {/* Top Header Row */}
      <div className="criteria-card-header">
        <div className="criteria-title-group">
          <span className="criteria-order-badge">#{index + 1}</span>
          {isEditing ? (
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="criteria-inline-input"
              placeholder="Criterion name..."
              autoFocus
            />
          ) : (
            <h4 className="criteria-name">
              {criterion.name}
              {criterion.mandatory && (
                <span className="criteria-mandatory-badge">Mandatory Gate</span>
              )}
            </h4>
          )}
        </div>

        {/* Action Buttons */}
        <div className="criteria-actions-group">
          {!isReadOnly && (
            <>
              {isEditing ? (
                <button
                  type="button"
                  className="criteria-btn-action save"
                  onClick={handleSaveInline}
                  title="Done editing"
                >
                  <Check size={14} />
                  <span>Done</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="criteria-btn-action"
                  onClick={() => setIsEditing(true)}
                  title="Edit details"
                >
                  <Edit2 size={13} />
                </button>
              )}

              <button
                type="button"
                className="criteria-btn-action"
                onClick={onMoveUp}
                disabled={index === 0}
                title="Move up"
              >
                <ChevronUp size={15} />
              </button>

              <button
                type="button"
                className="criteria-btn-action"
                onClick={onMoveDown}
                disabled={index === totalCount - 1}
                title="Move down"
              >
                <ChevronDown size={15} />
              </button>

              <button
                type="button"
                className="criteria-btn-action delete"
                onClick={onDelete}
                title="Remove criterion"
              >
                <Trash2 size={14} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Description & Evidence */}
      <div className="criteria-card-body">
        {isEditing ? (
          <div className="criteria-edit-fields">
            <div>
              <label className="criteria-field-label">Evaluation Definition</label>
              <textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="criteria-textarea"
                rows={2}
                placeholder="What competency or standard is being measured..."
              />
            </div>
            <div>
              <label className="criteria-field-label">Evidence Guidance for Interviewers</label>
              <textarea
                value={editGuidance}
                onChange={(e) => setEditGuidance(e.target.value)}
                className="criteria-textarea"
                rows={2}
                placeholder="Specific artifacts, code samples, or rubric questions to look for..."
              />
            </div>
          </div>
        ) : (
          <>
            <p className="criteria-description">{criterion.description}</p>
            {criterion.evidenceGuidance && (
              <div className="criteria-evidence-box">
                <FileCheck2 size={14} className="evidence-icon" />
                <div className="evidence-text">
                  <span className="evidence-label">Evidence Guidance:</span>{' '}
                  {criterion.evidenceGuidance}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer Controls: Weightage & Mandatory Toggle */}
      {!isReadOnly && (
        <div className="criteria-card-footer">
          <div className="criteria-weight-control">
            <label className="weight-control-label">
              <Percent size={13} />
              <span>Weight:</span>
            </label>
            <div className="weight-input-group">
              <input
                type="number"
                min={0}
                max={100}
                step={5}
                value={criterion.weight}
                onChange={(e) => handleWeightChange(e.target.value)}
                className="criteria-weight-input"
              />
              <span className="weight-suffix">%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={criterion.weight}
              onChange={(e) => handleWeightChange(e.target.value)}
              className="criteria-weight-slider"
            />
          </div>

          <label className="criteria-mandatory-checkbox-label">
            <input
              type="checkbox"
              checked={criterion.mandatory}
              onChange={handleToggleMandatory}
              className="criteria-checkbox"
            />
            <span>Must pass (Mandatory requirement)</span>
          </label>
        </div>
      )}
    </div>
  );
};
