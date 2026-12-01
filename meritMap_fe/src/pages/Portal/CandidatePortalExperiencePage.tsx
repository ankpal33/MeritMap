import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Briefcase, Plus, Trash2, ArrowRight, ArrowLeft, Save, Check, CheckCircle2 } from 'lucide-react';
import { candidatePortalService } from '../../services/portal/candidatePortalService';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { positionsService } from '../../services/positionsService';
import { CandidateProfileSubmission, CandidateExperienceSubmission } from '../../types';
import { Button } from '../../components/common/Button';

export const CandidatePortalExperiencePage: React.FC = () => {
  const { invitationId } = useParams<{ invitationId: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState<CandidateProfileSubmission | null>(null);
  const [experiences, setExperiences] = useState<CandidateExperienceSubmission[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!invitationId) return;
    const inv = candidateInvitationService.getInvitationById(invitationId);
    if (!inv) return;
    const pos = positionsService.getPositionById(inv.positionId);
    if (!pos) return;

    const sub = candidatePortalService.getOrCreateSubmission(inv, pos);
    setSubmission(sub);
    setExperiences(sub.experiences || []);
  }, [invitationId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleAddExperience = () => {
    const newExp: CandidateExperienceSubmission = {
      id: `exp_manual_${Date.now()}`,
      company: '',
      designation: '',
      startDate: '',
      endDate: '',
      isCurrent: false,
      location: '',
      responsibilities: [''],
      achievements: [''],
      technologies: [],
      provenance: 'candidate_provided',
      reviewStatus: 'Pending'
    };
    setExperiences((prev) => [newExp, ...prev]);
  };

  const handleUpdateExp = (id: string, field: keyof CandidateExperienceSubmission, value: any) => {
    setExperiences((prev) =>
      prev.map((exp) => {
        if (exp.id === id) {
          const isEdited = exp.provenance === 'cv_extracted';
          return {
            ...exp,
            [field]: value,
            provenance: isEdited ? 'candidate_edited' : exp.provenance
          };
        }
        return exp;
      })
    );
  };

  const handleRemoveExp = (id: string) => {
    setExperiences((prev) => prev.filter((exp) => exp.id !== id));
  };

  const handleSaveDraft = () => {
    if (!submission) return;
    submission.experiences = experiences;
    candidatePortalService.saveDraft(submission);
    showToast('Work history saved.');
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submission) return;
    submission.experiences = experiences;
    candidatePortalService.saveDraft(submission);
    navigate(`/candidate-portal/${invitationId}/projects`);
  };

  if (!submission) return null;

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
          <span className="step-count-pill">Step 2 of 6</span>
          <h2 className="portal-page-title">Employment History</h2>
          <p className="portal-page-subtitle">
            Review, add, or refine your professional work experience.
          </p>
        </div>

        <div className="portal-header-actions">
          <Button variant="secondary" size="sm" onClick={handleAddExperience}>
            <Plus size={13} />
            <span>Add Role</span>
          </Button>

          <Button variant="secondary" size="sm" onClick={handleSaveDraft}>
            <Save size={13} />
            <span>Save Draft</span>
          </Button>
        </div>
      </div>

      <form onSubmit={handleNext}>
        <div className="portal-cards-list">
          {experiences.length > 0 ? (
            experiences.map((exp, index) => (
              <div key={exp.id} className="portal-form-card">
                <div className="card-item-topbar">
                  <div className="card-item-title-wrap">
                    <span className="card-item-index">{index + 1}</span>
                    <h4 className="card-item-heading">
                      {exp.designation || exp.company ? `${exp.designation || 'Role'} at ${exp.company || 'Company'}` : 'New Employment Record'}
                    </h4>
                    <span className="provenance-tag">
                      {exp.provenance === 'cv_extracted' ? 'Extracted from CV' : exp.provenance === 'candidate_edited' ? 'Edited' : 'Candidate Provided'}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="card-item-delete-btn"
                    onClick={() => handleRemoveExp(exp.id)}
                    title="Remove experience entry"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="form-grid-2" style={{ marginTop: '1rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">Company / Organization *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="e.g. Acme Technologies"
                      value={exp.company}
                      onChange={(e) => handleUpdateExp(exp.id, 'company', e.target.value)}
                    />
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">Job Title / Designation *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="e.g. Staff Software Engineer"
                      value={exp.designation}
                      onChange={(e) => handleUpdateExp(exp.id, 'designation', e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-grid-3" style={{ marginTop: '1rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">Start Date *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="e.g. 2021 or Jan 2021"
                      value={exp.startDate}
                      onChange={(e) => handleUpdateExp(exp.id, 'startDate', e.target.value)}
                    />
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">End Date</label>
                    <input
                      type="text"
                      className="form-input"
                      disabled={exp.isCurrent}
                      placeholder={exp.isCurrent ? 'Present' : 'e.g. 2024 or Present'}
                      value={exp.isCurrent ? 'Present' : exp.endDate}
                      onChange={(e) => handleUpdateExp(exp.id, 'endDate', e.target.value)}
                    />
                  </div>

                  <div className="form-field-group" style={{ justifyContent: 'center' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '1.5rem', fontSize: '13px', color: '#334155' }}>
                      <input
                        type="checkbox"
                        checked={exp.isCurrent}
                        onChange={(e) => {
                          handleUpdateExp(exp.id, 'isCurrent', e.target.checked);
                          if (e.target.checked) handleUpdateExp(exp.id, 'endDate', 'Present');
                        }}
                      />
                      <span>Current Position</span>
                    </label>
                  </div>
                </div>

                <div className="form-field-group" style={{ marginTop: '1rem' }}>
                  <label className="form-field-label">Key Responsibilities (One per line)</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    placeholder="Describe your primary technical or leadership contributions..."
                    value={(exp.responsibilities || []).join('\n')}
                    onChange={(e) =>
                      handleUpdateExp(
                        exp.id,
                        'responsibilities',
                        e.target.value.split('\n').filter(Boolean)
                      )
                    }
                  />
                </div>

                <div className="form-field-group" style={{ marginTop: '1rem' }}>
                  <label className="form-field-label">Measurable Achievements & Outcomes</label>
                  <textarea
                    className="form-textarea"
                    rows={2}
                    placeholder="e.g. Improved site performance by 40%, led zero-downtime database migration..."
                    value={(exp.achievements || []).join('\n')}
                    onChange={(e) =>
                      handleUpdateExp(
                        exp.id,
                        'achievements',
                        e.target.value.split('\n').filter(Boolean)
                      )
                    }
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="portal-empty-card">
              <Briefcase size={32} color="#94a3b8" />
              <h4>No Employment Records Yet</h4>
              <p>Add your past roles or upload a CV to populate your career history.</p>
              <Button variant="secondary" size="sm" type="button" onClick={handleAddExperience}>
                <Plus size={13} />
                <span>Add First Role</span>
              </Button>
            </div>
          )}
        </div>

        {/* Wizard Footer Navigation */}
        <div className="portal-wizard-nav">
          <Button
            variant="secondary"
            size="md"
            type="button"
            onClick={() => navigate(`/candidate-portal/${invitationId}/profile`)}
          >
            <ArrowLeft size={14} />
            <span>Back to Profile</span>
          </Button>

          <Button variant="primary" size="md" type="submit">
            <span>Continue to Projects</span>
            <ArrowRight size={14} />
          </Button>
        </div>
      </form>
    </div>
  );
};
