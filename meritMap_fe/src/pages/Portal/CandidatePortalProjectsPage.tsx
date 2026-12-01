import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layers, Plus, Trash2, ArrowRight, ArrowLeft, Save, Check, Globe } from 'lucide-react';
import { candidatePortalService } from '../../services/portal/candidatePortalService';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { positionsService } from '../../services/positionsService';
import { CandidateProfileSubmission, CandidateProjectSubmission } from '../../types';
import { Button } from '../../components/common/Button';

export const CandidatePortalProjectsPage: React.FC = () => {
  const { invitationId } = useParams<{ invitationId: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState<CandidateProfileSubmission | null>(null);
  const [projects, setProjects] = useState<CandidateProjectSubmission[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!invitationId) return;
    const inv = candidateInvitationService.getInvitationById(invitationId);
    if (!inv) return;
    const pos = positionsService.getPositionById(inv.positionId);
    if (!pos) return;

    const sub = candidatePortalService.getOrCreateSubmission(inv, pos);
    setSubmission(sub);
    setProjects(sub.projects || []);
  }, [invitationId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleAddProject = () => {
    const newProj: CandidateProjectSubmission = {
      id: `proj_${Date.now()}`,
      name: '',
      role: '',
      description: '',
      technologies: [],
      individualContribution: '',
      outcomes: '',
      projectUrl: '',
      provenance: 'candidate_provided',
      reviewStatus: 'Pending'
    };
    setProjects((prev) => [newProj, ...prev]);
  };

  const handleUpdateProj = (id: string, field: keyof CandidateProjectSubmission, value: any) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return { ...p, [field]: value };
        }
        return p;
      })
    );
  };

  const handleRemoveProj = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSaveDraft = () => {
    if (!submission) return;
    submission.projects = projects;
    candidatePortalService.saveDraft(submission);
    showToast('Projects saved.');
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submission) return;
    submission.projects = projects;
    candidatePortalService.saveDraft(submission);
    navigate(`/candidate-portal/${invitationId}/skills`);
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
          <span className="step-count-pill">Step 3 of 6</span>
          <h2 className="portal-page-title">Key Projects & Deliverables</h2>
          <p className="portal-page-subtitle">
            Highlight prominent projects, open-source work, or architectures you led.
          </p>
        </div>

        <div className="portal-header-actions">
          <Button variant="secondary" size="sm" onClick={handleAddProject}>
            <Plus size={13} />
            <span>Add Project</span>
          </Button>

          <Button variant="secondary" size="sm" onClick={handleSaveDraft}>
            <Save size={13} />
            <span>Save Draft</span>
          </Button>
        </div>
      </div>

      <form onSubmit={handleNext}>
        <div className="portal-cards-list">
          {projects.length > 0 ? (
            projects.map((proj, index) => (
              <div key={proj.id} className="portal-form-card">
                <div className="card-item-topbar">
                  <div className="card-item-title-wrap">
                    <span className="card-item-index">{index + 1}</span>
                    <h4 className="card-item-heading">
                      {proj.name || 'New Project Record'}
                    </h4>
                    <span className="provenance-tag">Candidate Provided</span>
                  </div>

                  <button
                    type="button"
                    className="card-item-delete-btn"
                    onClick={() => handleRemoveProj(proj.id)}
                    title="Remove project entry"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="form-grid-2" style={{ marginTop: '1rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">Project Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="e.g. Real-Time Telemetry Dashboard"
                      value={proj.name}
                      onChange={(e) => handleUpdateProj(proj.id, 'name', e.target.value)}
                    />
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">Your Role on the Project *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="e.g. Lead Frontend Architect"
                      value={proj.role}
                      onChange={(e) => handleUpdateProj(proj.id, 'role', e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-field-group" style={{ marginTop: '1rem' }}>
                  <label className="form-field-label">Project Overview & Scope *</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    required
                    placeholder="Describe the system problem, tech stack, and architectural approach..."
                    value={proj.description}
                    onChange={(e) => handleUpdateProj(proj.id, 'description', e.target.value)}
                  />
                </div>

                <div className="form-grid-2" style={{ marginTop: '1rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">Individual Ownership & Contribution</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Built WebSocket synchronization and virtualized grid"
                      value={proj.individualContribution || ''}
                      onChange={(e) => handleUpdateProj(proj.id, 'individualContribution', e.target.value)}
                    />
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">Outcomes & Metrics</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Decreased latency by 60%, scaled to 100k users"
                      value={proj.outcomes || ''}
                      onChange={(e) => handleUpdateProj(proj.id, 'outcomes', e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-field-group" style={{ marginTop: '1rem' }}>
                  <label className="form-field-label">Project URL / Repository Link (Optional)</label>
                  <input
                    type="url"
                    className="form-input"
                    placeholder="https://github.com/..."
                    value={proj.projectUrl || ''}
                    onChange={(e) => handleUpdateProj(proj.id, 'projectUrl', e.target.value)}
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="portal-empty-card">
              <Layers size={32} color="#94a3b8" />
              <h4>No Projects Added</h4>
              <p>Adding flagship projects provides strong evidence for architecture and technical leadership.</p>
              <Button variant="secondary" size="sm" type="button" onClick={handleAddProject}>
                <Plus size={13} />
                <span>Add a Project</span>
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
            onClick={() => navigate(`/candidate-portal/${invitationId}/experience`)}
          >
            <ArrowLeft size={14} />
            <span>Back to Experience</span>
          </Button>

          <Button variant="primary" size="md" type="submit">
            <span>Continue to Skills & Education</span>
            <ArrowRight size={14} />
          </Button>
        </div>
      </form>
    </div>
  );
};
