import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { HelpCircle, MessageSquare, ArrowRight, ArrowLeft, Save, Check, ShieldCheck, Sparkles } from 'lucide-react';
import { candidatePortalService } from '../../services/portal/candidatePortalService';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { positionsService } from '../../services/positionsService';
import {
  CandidateProfileSubmission,
  CandidateQuestion,
  CandidateQuestionResponse,
  Position
} from '../../types';
import { Button } from '../../components/common/Button';

export const CandidatePortalQuestionsPage: React.FC = () => {
  const { invitationId } = useParams<{ invitationId: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState<CandidateProfileSubmission | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [questions, setQuestions] = useState<CandidateQuestion[]>([]);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!invitationId) return;
    const inv = candidateInvitationService.getInvitationById(invitationId);
    if (!inv) return;
    const pos = positionsService.getPositionById(inv.positionId);
    if (!pos) return;

    setPosition(pos);
    const sub = candidatePortalService.getOrCreateSubmission(inv, pos);
    setSubmission(sub);

    const generatedQs = candidatePortalService.generatePositionQuestions(pos);
    setQuestions(generatedQs);

    // Load existing answers
    const initialResp: Record<string, string> = {};
    (sub.questionResponses || []).forEach((qr) => {
      initialResp[qr.questionId] = qr.answer;
    });
    setResponses(initialResp);
  }, [invitationId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleAnswerChange = (questionId: string, answer: string) => {
    setResponses((prev) => ({ ...prev, [questionId]: answer }));
  };

  const assembleResponses = (): CandidateQuestionResponse[] => {
    return questions.map((q) => ({
      questionId: q.id,
      questionText: q.questionText,
      criterionId: q.criterionId,
      criterionName: q.criterionName,
      answer: responses[q.id] || '',
      submittedAt: new Date().toISOString()
    }));
  };

  const handleSaveDraft = () => {
    if (!submission) return;
    submission.questionResponses = assembleResponses();
    candidatePortalService.saveDraft(submission);
    showToast('Question responses saved.');
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submission) return;
    submission.questionResponses = assembleResponses();
    candidatePortalService.saveDraft(submission);
    navigate(`/candidate-portal/${invitationId}/review`);
  };

  if (!submission || !position) return null;

  return (
    <div className="portal-step-page-container">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="portal-toast">
          <Check size={15} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="portal-page-header">
        <div>
          <span className="step-count-pill">Step 5 of 6</span>
          <h2 className="portal-page-title">Role-Specific Questions</h2>
          <p className="portal-page-subtitle">
            Provide direct context and architectural examples matching the requirements for <strong>{position.title}</strong>.
          </p>
        </div>

        <div className="portal-header-actions">
          <Button variant="secondary" size="sm" onClick={handleSaveDraft}>
            <Save size={13} />
            <span>Save Draft</span>
          </Button>
        </div>
      </div>

      <form onSubmit={handleNext}>
        <div className="portal-cards-list">
          {questions.map((q, index) => (
            <div key={q.id} className="portal-form-card">
              <div className="card-item-topbar">
                <div className="card-item-title-wrap">
                  <span className="card-item-index">{index + 1}</span>
                  {q.criterionName && (
                    <span className="question-criterion-tag">
                      Evaluates: {q.criterionName}
                    </span>
                  )}
                  {q.isRequired ? (
                    <span className="question-req-tag req">Required</span>
                  ) : (
                    <span className="question-req-tag opt">Optional</span>
                  )}
                </div>
              </div>

              <div style={{ marginTop: '0.875rem' }}>
                <h4 style={{ fontSize: '14.5px', fontWeight: 600, color: '#0f172a', lineHeight: 1.5, margin: 0 }}>
                  {q.questionText}
                </h4>
                <p style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', marginBottom: '0.875rem' }}>
                  {q.rationale}
                </p>

                <div className="form-field-group">
                  <textarea
                    className="form-textarea"
                    rows={4}
                    required={q.isRequired}
                    placeholder="Type your response with specific examples, metrics, or technologies..."
                    value={responses[q.id] || ''}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Wizard Footer Navigation */}
        <div className="portal-wizard-nav">
          <Button
            variant="secondary"
            size="md"
            type="button"
            onClick={() => navigate(`/candidate-portal/${invitationId}/skills`)}
          >
            <ArrowLeft size={14} />
            <span>Back to Skills</span>
          </Button>

          <Button variant="primary" size="md" type="submit">
            <span>Continue to Final Review</span>
            <ArrowRight size={14} />
          </Button>
        </div>
      </form>
    </div>
  );
};
