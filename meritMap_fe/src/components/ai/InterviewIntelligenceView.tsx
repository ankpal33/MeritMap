import React, { useState } from 'react';
import {
  HelpCircle,
  Bookmark,
  BookmarkCheck,
  Copy,
  Check,
  Trash2,
  Plus,
  MessageSquare,
  Sparkles,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { InterviewQuestion, QuestionCategory } from '../../services/ai/aiTypes';
import { Button } from '../common/Button';

interface InterviewIntelligenceViewProps {
  questions: InterviewQuestion[];
  onToggleSave: (questionId: string) => void;
  onRemoveQuestion: (questionId: string) => void;
  onAddCustomQuestion: (question: Omit<InterviewQuestion, 'id'>) => void;
}

const CATEGORIES: (QuestionCategory | 'All')[] = [
  'All',
  'Technical',
  'Experience Validation',
  'Problem Solving',
  'Project Deep Dive',
  'Domain Knowledge',
  'Communication'
];

export const InterviewIntelligenceView: React.FC<InterviewIntelligenceViewProps> = ({
  questions,
  onToggleSave,
  onRemoveQuestion,
  onAddCustomQuestion
}) => {
  const [selectedCategory, setSelectedCategory] = useState<QuestionCategory | 'All'>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State for custom question
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newCategory, setNewCategory] = useState<QuestionCategory>('Technical');
  const [newRationale, setNewRationale] = useState('');
  const [newIndicators, setNewIndicators] = useState('');
  const [newFollowUp, setNewFollowUp] = useState('');

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;

    onAddCustomQuestion({
      question: newQuestionText.trim(),
      category: newCategory,
      rationale: newRationale.trim() || 'Custom interviewer question added during evaluation review.',
      strongAnswerIndicators: newIndicators
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      followUpQuestion: newFollowUp.trim(),
      saved: true
    });

    // Reset
    setNewQuestionText('');
    setNewRationale('');
    setNewIndicators('');
    setNewFollowUp('');
    setIsAddModalOpen(false);
  };

  const filteredQuestions =
    selectedCategory === 'All'
      ? questions
      : questions.filter((q) => q.category === selectedCategory);

  return (
    <div className="eval-section-card">
      <div className="eval-section-header">
        <div className="eval-section-title-wrap">
          <MessageSquare size={18} className="eval-section-icon" />
          <h3 className="eval-section-title">Interview Intelligence & Question Generator</h3>
        </div>
        <div className="eval-header-actions-row">
          <Button variant="secondary" size="sm" onClick={() => setIsAddModalOpen(true)}>
            <Plus size={14} />
            <span>Add Custom Question</span>
          </Button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="question-category-filters">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`category-filter-pill ${selectedCategory === cat ? 'is-active' : ''}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
            {cat !== 'All' && (
              <span className="cat-count">
                {questions.filter((q) => q.category === cat).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Questions List */}
      <div className="interview-questions-list">
        {filteredQuestions.length > 0 ? (
          filteredQuestions.map((q) => (
            <div key={q.id} className="interview-question-card">
              <div className="question-card-header">
                <div className="question-meta-group">
                  <span className={`question-category-badge cat-${q.category.toLowerCase().replace(/\s+/g, '-')}`}>
                    {q.category}
                  </span>
                  {q.criterionName && (
                    <span className="question-criterion-tag">
                      Target: {q.criterionName}
                    </span>
                  )}
                  {q.isCustom && <span className="question-custom-tag">Custom Added</span>}
                </div>

                <div className="question-actions-group">
                  <button
                    type="button"
                    className="question-action-icon-btn"
                    title={copiedId === q.id ? 'Copied!' : 'Copy to clipboard'}
                    onClick={() => handleCopy(q.question, q.id)}
                  >
                    {copiedId === q.id ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                  </button>

                  <button
                    type="button"
                    className={`question-action-icon-btn ${q.saved ? 'is-saved' : ''}`}
                    title={q.saved ? 'Remove from saved' : 'Save for interview loop'}
                    onClick={() => onToggleSave(q.id)}
                  >
                    {q.saved ? <BookmarkCheck size={15} color="#6366f1" /> : <Bookmark size={15} />}
                  </button>

                  <button
                    type="button"
                    className="question-action-icon-btn delete-btn"
                    title="Remove question"
                    onClick={() => onRemoveQuestion(q.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Main Question Text */}
              <h4 className="interview-question-text">{q.question}</h4>

              {/* Rationale & Indicators */}
              <div className="question-details-grid">
                <div className="question-rationale-box">
                  <span className="details-box-label">Interviewer Rationale:</span>
                  <p className="details-box-text">{q.rationale}</p>
                </div>

                {q.strongAnswerIndicators && q.strongAnswerIndicators.length > 0 && (
                  <div className="question-indicators-box">
                    <span className="details-box-label">Strong Signals to Look For:</span>
                    <ul className="indicators-bullet-list">
                      {q.strongAnswerIndicators.map((ind, idx) => (
                        <li key={idx}>{ind}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Follow Up Question */}
              {q.followUpQuestion && (
                <div className="question-followup-strip">
                  <ArrowRight size={13} color="#6366f1" style={{ flexShrink: 0 }} />
                  <div>
                    <strong>Suggested Follow-Up:</strong> {q.followUpQuestion}
                  </div>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="no-questions-placeholder">
            <p>No questions found in this category.</p>
          </div>
        )}
      </div>

      {/* Add Custom Question Modal */}
      {isAddModalOpen && (
        <div className="modal-backdrop-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="modal-dialog-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-dialog-header">
              <div className="modal-icon-wrapper">
                <MessageSquare size={20} color="#6366f1" />
              </div>
              <div className="modal-header-texts">
                <h3 className="modal-dialog-title">Add Custom Interview Question</h3>
                <p className="modal-dialog-desc">Create a targeted interview question to include in the scorecard.</p>
              </div>
            </div>

            <form onSubmit={handleSaveCustom}>
              <div className="modal-dialog-body" style={{ padding: '0 1.5rem 1.25rem' }}>
                <div className="form-field-group" style={{ marginBottom: '1rem' }}>
                  <label className="form-field-label">Question Text *</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    placeholder="Enter the main interview question..."
                    required
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                  />
                </div>

                <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">Category</label>
                    <select
                      className="form-select"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as QuestionCategory)}
                    >
                      {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">Rationale</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Why ask this question?"
                      value={newRationale}
                      onChange={(e) => setNewRationale(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-field-group" style={{ marginBottom: '1rem' }}>
                  <label className="form-field-label">Strong Signals (one per line)</label>
                  <textarea
                    className="form-textarea"
                    rows={2}
                    placeholder="Key concepts, metrics, or methods a great candidate mentions..."
                    value={newIndicators}
                    onChange={(e) => setNewIndicators(e.target.value)}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Suggested Follow-Up Question</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. How would you test that under high load?"
                    value={newFollowUp}
                    onChange={(e) => setNewFollowUp(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-dialog-footer">
                <Button variant="secondary" size="md" onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="md" type="submit">
                  Save Question
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
