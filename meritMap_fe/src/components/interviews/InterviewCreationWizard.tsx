import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Calendar,
  Clock,
  Video,
  MapPin,
  Users,
  FileQuestion,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ChevronRight
} from 'lucide-react';
import {
  Candidate,
  Position,
  InterviewRound,
  AssignedInterviewer,
  InterviewQuestion,
  DEMO_INTERVIEWERS
} from '../../types';
import { candidatesService } from '../../services/candidatesService';
import { positionsService } from '../../services/positionsService';
import { interviewService } from '../../services/interviews/interviewService';
import { interviewQuestionService } from '../../services/interviews/interviewQuestionService';
import { Button } from '../common/Button';

interface InterviewCreationWizardProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedCandidateId?: string;
  onInterviewCreated?: () => void;
}

export const InterviewCreationWizard: React.FC<InterviewCreationWizardProps> = ({
  isOpen,
  onClose,
  preselectedCandidateId,
  onInterviewCreated
}) => {
  const [step, setStep] = useState(1);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);

  // Step 1: Candidate Selection
  const [selectedCandidateId, setSelectedCandidateId] = useState(preselectedCandidateId || '');

  // Step 2: Interview Details
  const [title, setTitle] = useState('');
  const [round, setRound] = useState<InterviewRound>('Technical Interview');
  const [customRoundName, setCustomRoundName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('11:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [timeZone, setTimeZone] = useState('PST (UTC-8)');
  const [mode, setMode] = useState<'Online' | 'In-person'>('Online');
  const [meetingLocationOrUrl, setMeetingLocationOrUrl] = useState('https://meet.google.com/mmp-eval-session');
  const [notes, setNotes] = useState('');

  // Step 3: Assigned Interviewers
  const [assignedInterviewers, setAssignedInterviewers] = useState<AssignedInterviewer[]>([
    DEMO_INTERVIEWERS[0]
  ]);

  // Step 4: Structured Interview Kit Questions
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const cList = candidatesService.getCandidates();
      const pList = positionsService.getPositions();
      setCandidates(cList);
      setPositions(pList);

      const targetCandId = preselectedCandidateId || cList[0]?.id || '';
      setSelectedCandidateId(targetCandId);

      const cand = cList.find((c) => c.id === targetCandId);
      if (cand) {
        setTitle(`Round 1: Technical & Competency Evaluation`);
      }
      setStep(1);
      setErrorMsg(null);
    }
  }, [isOpen, preselectedCandidateId]);

  if (!isOpen) return null;

  const currentCandidate = candidates.find((c) => c.id === selectedCandidateId) || null;
  const currentPosition = currentCandidate
    ? positions.find((p) => p.id === currentCandidate.positionId) || null
    : null;

  const handleCandidateChange = (candId: string) => {
    setSelectedCandidateId(candId);
    const cand = candidates.find((c) => c.id === candId);
    if (cand) {
      setTitle(`${round} Evaluation — ${cand.fullName}`);
    }
  };

  const handleRoundChange = (newRound: InterviewRound) => {
    setRound(newRound);
    if (currentCandidate) {
      setTitle(`${newRound} Evaluation — ${currentCandidate.fullName}`);
    }
  };

  const handleToggleInterviewer = (interviewer: AssignedInterviewer) => {
    setAssignedInterviewers((prev) => {
      const exists = prev.some((i) => i.id === interviewer.id);
      if (exists) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter((i) => i.id !== interviewer.id);
      }
      return [...prev, interviewer];
    });
  };

  const handleGenerateQuestions = () => {
    if (!currentCandidate || !currentPosition) return;
    const generated = interviewQuestionService.generateKitQuestions(
      currentPosition,
      currentCandidate,
      round
    );
    // Assign default interviewer if available
    const assignedWithInterviewer = generated.map((q, i) => {
      const assignedInv = assignedInterviewers[i % assignedInterviewers.length];
      return {
        ...q,
        assignedInterviewerId: assignedInv?.id,
        assignedInterviewerName: assignedInv?.name
      };
    });
    setQuestions(assignedWithInterviewer);
  };

  const handleAddQuestion = () => {
    const newQ: InterviewQuestion = {
      id: `q_custom_${Date.now()}`,
      questionText: '',
      category: 'Problem solving',
      intendedCompetency: '',
      expectedEvidenceGuidance: '',
      displayOrder: questions.length + 1,
      isGenerated: false
    };
    setQuestions((prev) => [...prev, newQ]);
  };

  const handleUpdateQuestion = (id: string, field: keyof InterviewQuestion, val: any) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, [field]: val } : q))
    );
  };

  const handleRemoveQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleNextStep = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!selectedCandidateId) {
        setErrorMsg('Please select a candidate.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!title.trim() || !date || !startTime) {
        setErrorMsg('Please fill out all required schedule fields.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (assignedInterviewers.length === 0) {
        setErrorMsg('Please assign at least one interviewer.');
        return;
      }
      if (questions.length === 0) {
        handleGenerateQuestions();
      }
      setStep(4);
    } else if (step === 4) {
      setStep(5);
    }
  };

  const handleSaveInterview = () => {
    if (!currentCandidate || !currentPosition) return;

    try {
      interviewService.createInterview({
        candidateId: currentCandidate.id,
        positionId: currentPosition.id,
        title,
        round,
        customRoundName: round === 'Custom Round' ? customRoundName : undefined,
        date,
        startTime,
        durationMinutes,
        timeZone,
        mode,
        meetingLocationOrUrl,
        assignedInterviewers,
        questions,
        notes
      });

      if (onInterviewCreated) onInterviewCreated();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to schedule interview.');
    }
  };

  const WIZARD_STEPS = [
    { num: 1, title: 'Select Candidate' },
    { num: 2, title: 'Interview Details' },
    { num: 3, title: 'Assign Interviewers' },
    { num: 4, title: 'Interview Kit' },
    { num: 5, title: 'Review & Save' }
  ];

  return (
    <div className="modal-backdrop-overlay" onClick={onClose}>
      <div
        className="modal-dialog-panel"
        style={{ maxWidth: '780px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="modal-dialog-header">
          <div className="modal-icon-wrapper">
            <Calendar size={20} color="#6366f1" />
          </div>
          <div className="modal-header-texts">
            <h3 className="modal-dialog-title">Schedule Structured Interview</h3>
            <p className="modal-dialog-desc">
              Create an evaluation round with structured rubric questions and assigned scorecards.
            </p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Stepper Progress */}
        <div className="wizard-stepper-strip">
          {WIZARD_STEPS.map((s) => {
            const isActive = step === s.num;
            const isDone = step > s.num;
            return (
              <div
                key={s.num}
                className={`wizard-step-node ${isActive ? 'is-active' : ''} ${
                  isDone ? 'is-done' : ''
                }`}
              >
                <div className="node-circle">
                  {isDone ? <CheckCircle2 size={13} /> : s.num}
                </div>
                <span className="node-label">{s.title}</span>
              </div>
            );
          })}
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="wizard-error-banner">
            <AlertCircle size={15} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="modal-dialog-body" style={{ minHeight: '340px' }}>
          {/* STEP 1: SELECT CANDIDATE */}
          {step === 1 && (
            <div>
              <div className="form-field-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-field-label">Target Candidate *</label>
                <select
                  className="form-select"
                  value={selectedCandidateId}
                  onChange={(e) => handleCandidateChange(e.target.value)}
                >
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} — {c.designation} ({c.positionTitle || 'Open Position'})
                    </option>
                  ))}
                </select>
              </div>

              {currentCandidate && (
                <div className="candidate-preview-box">
                  <div className="preview-avatar-wrap">
                    <img
                      src={
                        currentCandidate.avatar ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'
                      }
                      alt={currentCandidate.fullName}
                      className="preview-avatar"
                    />
                  </div>
                  <div className="preview-details">
                    <h4 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>
                      {currentCandidate.fullName}
                    </h4>
                    <div style={{ fontSize: '13px', color: '#6366f1', marginTop: '2px' }}>
                      Applied for: <strong>{currentCandidate.positionTitle}</strong> (
                      {currentCandidate.positionDepartment || 'Engineering'})
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                      Experience: {currentCandidate.totalExperience} yrs • Stage:{' '}
                      <span className="stage-pill">{currentCandidate.applicationStatus}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: INTERVIEW DETAILS */}
          {step === 2 && (
            <div>
              <div className="form-field-group" style={{ marginBottom: '1rem' }}>
                <label className="form-field-label">Interview Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Round 2: Distributed Systems Design & Architecture"
                />
              </div>

              <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">Interview Round *</label>
                  <select
                    className="form-select"
                    value={round}
                    onChange={(e) => handleRoundChange(e.target.value as InterviewRound)}
                  >
                    <option value="Screening">Screening Round</option>
                    <option value="Technical Interview">Technical Interview</option>
                    <option value="System Design">System Design</option>
                    <option value="Managerial Interview">Managerial Interview</option>
                    <option value="Cultural and Collaboration Discussion">Cultural & Collaboration Discussion</option>
                    <option value="Final Interview">Final Interview</option>
                    <option value="Custom Round">Custom Round</option>
                  </select>
                </div>

                {round === 'Custom Round' && (
                  <div className="form-field-group">
                    <label className="form-field-label">Custom Round Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={customRoundName}
                      onChange={(e) => setCustomRoundName(e.target.value)}
                      placeholder="e.g. Product Pairing Lab"
                    />
                  </div>
                )}
              </div>

              <div className="form-grid-3" style={{ marginBottom: '1rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Start Time *</label>
                  <input
                    type="time"
                    className="form-input"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">Duration *</label>
                  <select
                    className="form-select"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(parseInt(e.target.value))}
                  >
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes</option>
                    <option value={60}>60 Minutes (Standard)</option>
                    <option value={90}>90 Minutes (Deep Lab)</option>
                  </select>
                </div>
              </div>

              <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
                <div className="form-field-group">
                  <label className="form-field-label">Interview Mode</label>
                  <select
                    className="form-select"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as any)}
                  >
                    <option value="Online">Online Video Call</option>
                    <option value="In-person">In-Person Meeting</option>
                  </select>
                </div>

                <div className="form-field-group">
                  <label className="form-field-label">
                    {mode === 'Online' ? 'Meeting URL (Manual Entry)' : 'Room / Location'}
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={meetingLocationOrUrl}
                    onChange={(e) => setMeetingLocationOrUrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Interview Notes & Context</label>
                <textarea
                  className="form-textarea"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional debrief reminders or candidate focal points..."
                />
              </div>
            </div>
          )}

          {/* STEP 3: ASSIGN INTERVIEWERS */}
          {step === 3 && (
            <div>
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>
                  Select Assigned Evaluators ({assignedInterviewers.length} Selected)
                </h4>
                <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
                  Each selected interviewer will receive an independent scorecard.
                </p>
              </div>

              <div className="interviewers-select-grid">
                {DEMO_INTERVIEWERS.map((inv) => {
                  const isAssigned = assignedInterviewers.some((i) => i.id === inv.id);
                  return (
                    <div
                      key={inv.id}
                      className={`interviewer-select-card ${isAssigned ? 'is-selected' : ''}`}
                      onClick={() => handleToggleInterviewer(inv)}
                    >
                      <div className="select-avatar">
                        <img src={inv.avatar} alt={inv.name} />
                      </div>
                      <div className="select-info">
                        <strong>{inv.name}</strong>
                        <div className="select-role">{inv.role}</div>
                        <div className="select-resp">{inv.responsibility}</div>
                      </div>
                      <div className="select-checkbox">
                        <input
                          type="checkbox"
                          checked={isAssigned}
                          onChange={() => {}}
                          aria-label={`Select ${inv.name}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: INTERVIEW KIT QUESTIONS */}
          {step === 4 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>
                    Structured Interview Kit Questions ({questions.length})
                  </h4>
                  <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
                    Tailored rubrics generated from {currentPosition?.title} criteria.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button variant="secondary" size="sm" icon={<Sparkles size={13} />} onClick={handleGenerateQuestions}>
                    Regenerate Demo AI Kit
                  </Button>
                  <Button variant="secondary" size="sm" icon={<Plus size={13} />} onClick={handleAddQuestion}>
                    Add Question
                  </Button>
                </div>
              </div>

              <div className="wizard-questions-list">
                {questions.map((q, idx) => (
                  <div key={q.id} className="wizard-q-card">
                    <div className="wizard-q-header">
                      <span className="q-badge">Q{idx + 1} • {q.category}</span>
                      <button
                        type="button"
                        className="btn-icon-danger"
                        onClick={() => handleRemoveQuestion(q.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <input
                      type="text"
                      className="form-input"
                      value={q.questionText}
                      onChange={(e) => handleUpdateQuestion(q.id, 'questionText', e.target.value)}
                      placeholder="Enter question text..."
                      style={{ marginBottom: '8px', fontWeight: 600 }}
                    />

                    <div className="form-grid-2">
                      <div>
                        <label className="form-mini-label">Intended Competency</label>
                        <input
                          type="text"
                          className="form-input"
                          value={q.intendedCompetency}
                          onChange={(e) => handleUpdateQuestion(q.id, 'intendedCompetency', e.target.value)}
                          placeholder="e.g. Distributed scale, fault tolerance"
                        />
                      </div>
                      <div>
                        <label className="form-mini-label">Expected Evidence Guidance</label>
                        <input
                          type="text"
                          className="form-input"
                          value={q.expectedEvidenceGuidance}
                          onChange={(e) => handleUpdateQuestion(q.id, 'expectedEvidenceGuidance', e.target.value)}
                          placeholder="What a strong answer should demonstrate..."
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW & SAVE */}
          {step === 5 && (
            <div className="wizard-summary-review">
              <div className="summary-group">
                <span className="summary-label">Candidate & Position</span>
                <div className="summary-val">
                  <strong>{currentCandidate?.fullName}</strong> ({currentPosition?.title})
                </div>
              </div>

              <div className="summary-grid-2">
                <div className="summary-group">
                  <span className="summary-label">Interview Title & Round</span>
                  <div className="summary-val">{title} ({round})</div>
                </div>
                <div className="summary-group">
                  <span className="summary-label">Schedule & Mode</span>
                  <div className="summary-val">
                    {date} at {startTime} ({durationMinutes} mins) • {mode}
                  </div>
                </div>
              </div>

              <div className="summary-group">
                <span className="summary-label">Assigned Evaluators ({assignedInterviewers.length})</span>
                <div className="summary-val">
                  {assignedInterviewers.map((i) => i.name).join(', ')}
                </div>
              </div>

              <div className="summary-group">
                <span className="summary-label">Interview Kit Questions ({questions.length})</span>
                <div className="summary-questions-preview">
                  {questions.map((q, i) => (
                    <div key={q.id} style={{ fontSize: '12.5px', marginBottom: '4px' }}>
                      <strong>Q{i + 1}:</strong> {q.questionText}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="modal-dialog-footer">
          {step > 1 ? (
            <Button
              variant="secondary"
              size="md"
              type="button"
              onClick={() => setStep((s) => s - 1)}
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </Button>
          ) : (
            <Button variant="secondary" size="md" type="button" onClick={onClose}>
              Cancel
            </Button>
          )}

          {step < 5 ? (
            <Button variant="primary" size="md" type="button" onClick={handleNextStep}>
              <span>Next</span>
              <ArrowRight size={14} />
            </Button>
          ) : (
            <Button variant="primary" size="md" type="button" onClick={handleSaveInterview}>
              <CheckCircle2 size={16} />
              <span>Save & Schedule Interview</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
