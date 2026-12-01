import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Award, GraduationCap, Plus, Trash2, ArrowRight, ArrowLeft, Save, Check, Code, ShieldCheck } from 'lucide-react';
import { candidatePortalService } from '../../services/portal/candidatePortalService';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { positionsService } from '../../services/positionsService';
import {
  CandidateProfileSubmission,
  CandidateSkillSubmission,
  CandidateEducationSubmission
} from '../../types';
import { Button } from '../../components/common/Button';

export const CandidatePortalSkillsPage: React.FC = () => {
  const { invitationId } = useParams<{ invitationId: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState<CandidateProfileSubmission | null>(null);
  const [skills, setSkills] = useState<CandidateSkillSubmission[]>([]);
  const [education, setEducation] = useState<CandidateEducationSubmission[]>([]);
  const [certifications, setCertifications] = useState<string[]>([]);

  // New Skill Input State
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCat, setNewSkillCat] = useState<'Technical' | 'Tools & Frameworks' | 'Soft Skills' | 'Domain'>('Technical');
  const [newSkillYrs, setNewSkillYrs] = useState<string>('');
  const [newSkillContext, setNewSkillContext] = useState('');

  // New Cert State
  const [newCert, setNewCert] = useState('');

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!invitationId) return;
    const inv = candidateInvitationService.getInvitationById(invitationId);
    if (!inv) return;
    const pos = positionsService.getPositionById(inv.positionId);
    if (!pos) return;

    const sub = candidatePortalService.getOrCreateSubmission(inv, pos);
    setSubmission(sub);
    setSkills(sub.skills || []);
    setEducation(sub.education || []);
    setCertifications(sub.certifications || []);
  }, [invitationId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;

    const newSk: CandidateSkillSubmission = {
      id: `sk_${Date.now()}`,
      name: newSkillName.trim(),
      category: newSkillCat,
      yearsOfExperience: newSkillYrs ? parseInt(newSkillYrs) : undefined,
      contextWhereUsed: newSkillContext.trim(),
      isSelfReported: true,
      provenance: 'candidate_provided',
      reviewStatus: 'Pending'
    };

    setSkills((prev) => [...prev, newSk]);
    setNewSkillName('');
    setNewSkillYrs('');
    setNewSkillContext('');
  };

  const handleRemoveSkill = (id: string) => {
    setSkills((prev) => prev.filter((s) => s.id !== id));
  };

  const handleAddEducation = () => {
    const newEdu: CandidateEducationSubmission = {
      id: `edu_${Date.now()}`,
      institution: '',
      qualification: '',
      specialization: '',
      graduationYear: '',
      provenance: 'candidate_provided',
      reviewStatus: 'Pending'
    };
    setEducation((prev) => [...prev, newEdu]);
  };

  const handleUpdateEdu = (id: string, field: keyof CandidateEducationSubmission, value: string) => {
    setEducation((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          return { ...e, [field]: value };
        }
        return e;
      })
    );
  };

  const handleRemoveEdu = (id: string) => {
    setEducation((prev) => prev.filter((e) => e.id !== id));
  };

  const handleAddCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCert.trim()) return;
    setCertifications((prev) => [...prev, newCert.trim()]);
    setNewCert('');
  };

  const handleRemoveCert = (index: number) => {
    setCertifications((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveDraft = () => {
    if (!submission) return;
    submission.skills = skills;
    submission.education = education;
    submission.certifications = certifications;
    candidatePortalService.saveDraft(submission);
    showToast('Skills & Education saved.');
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submission) return;
    submission.skills = skills;
    submission.education = education;
    submission.certifications = certifications;
    candidatePortalService.saveDraft(submission);
    navigate(`/candidate-portal/${invitationId}/questions`);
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
          <span className="step-count-pill">Step 4 of 6</span>
          <h2 className="portal-page-title">Skills & Education</h2>
          <p className="portal-page-subtitle">
            Confirm your technical competencies, usage context, and academic credentials.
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
        {/* SKILLS SECTION */}
        <div className="portal-form-card" style={{ marginBottom: '1.5rem' }}>
          <div className="form-card-title-row">
            <Code size={18} color="#6366f1" />
            <h3 className="form-card-title">Competencies & Skills ({skills.length})</h3>
          </div>

          {/* Add Skill Input Row */}
          <div className="portal-add-skill-box">
            <div className="form-grid-3">
              <div className="form-field-group">
                <label className="form-field-label">Skill / Technology Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. React 19, TypeScript, Kubernetes"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Category</label>
                <select
                  className="form-select"
                  value={newSkillCat}
                  onChange={(e) => setNewSkillCat(e.target.value as any)}
                >
                  <option value="Technical">Technical</option>
                  <option value="Tools & Frameworks">Tools & Frameworks</option>
                  <option value="Soft Skills">Soft Skills</option>
                  <option value="Domain">Domain</option>
                </select>
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Years of Experience (Optional)</label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  className="form-input"
                  placeholder="e.g. 5"
                  value={newSkillYrs}
                  onChange={(e) => setNewSkillYrs(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', alignItems: 'flex-end' }}>
              <div className="form-field-group" style={{ flex: 1 }}>
                <label className="form-field-label">Where did you use this skill? (Usage Context)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Architected design system at WebFoundry"
                  value={newSkillContext}
                  onChange={(e) => setNewSkillContext(e.target.value)}
                />
              </div>

              <Button
                variant="secondary"
                size="md"
                type="button"
                onClick={handleAddSkill}
                disabled={!newSkillName.trim()}
              >
                <Plus size={14} />
                <span>Add Skill</span>
              </Button>
            </div>
          </div>

          {/* Existing Skills Tags List */}
          <div className="portal-skills-list-grid" style={{ marginTop: '1.25rem' }}>
            {skills.map((sk) => (
              <div key={sk.id} className="portal-skill-badge-item">
                <div className="skill-badge-main">
                  <div className="skill-badge-name-row">
                    <strong className="skill-badge-name">{sk.name}</strong>
                    {sk.yearsOfExperience && (
                      <span className="skill-badge-yrs">{sk.yearsOfExperience} yrs</span>
                    )}
                  </div>
                  {sk.contextWhereUsed && (
                    <span className="skill-badge-context">{sk.contextWhereUsed}</span>
                  )}
                  <span className="skill-provenance-micro">
                    {sk.provenance === 'cv_extracted' ? 'Extracted' : 'Self-Reported'}
                  </span>
                </div>

                <button
                  type="button"
                  className="skill-badge-remove-btn"
                  onClick={() => handleRemoveSkill(sk.id)}
                  title="Remove skill"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* EDUCATION SECTION */}
        <div className="portal-form-card" style={{ marginBottom: '1.5rem' }}>
          <div className="form-card-title-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <GraduationCap size={18} color="#6366f1" />
              <h3 className="form-card-title">Education Credentials</h3>
            </div>
            <Button variant="secondary" size="sm" type="button" onClick={handleAddEducation}>
              <Plus size={13} />
              <span>Add Degree</span>
            </Button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
            {education.map((edu) => (
              <div key={edu.id} className="edu-item-row-box">
                <div className="form-grid-2">
                  <div className="form-field-group">
                    <label className="form-field-label">Institution / University *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="e.g. UC Berkeley"
                      value={edu.institution}
                      onChange={(e) => handleUpdateEdu(edu.id, 'institution', e.target.value)}
                    />
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">Degree / Qualification *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="e.g. B.S. or M.S."
                      value={edu.qualification}
                      onChange={(e) => handleUpdateEdu(edu.id, 'qualification', e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-grid-2" style={{ marginTop: '0.75rem' }}>
                  <div className="form-field-group">
                    <label className="form-field-label">Specialization / Major</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Computer Science"
                      value={edu.specialization}
                      onChange={(e) => handleUpdateEdu(edu.id, 'specialization', e.target.value)}
                    />
                  </div>

                  <div className="form-field-group">
                    <label className="form-field-label">Graduation Year</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 2018"
                      value={edu.graduationYear}
                      onChange={(e) => handleUpdateEdu(edu.id, 'graduationYear', e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="card-item-delete-btn"
                    onClick={() => handleRemoveEdu(edu.id)}
                    title="Remove education"
                  >
                    <Trash2 size={13} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CERTIFICATIONS SECTION */}
        <div className="portal-form-card" style={{ marginBottom: '1.5rem' }}>
          <div className="form-card-title-row">
            <Award size={18} color="#6366f1" />
            <h3 className="form-card-title">Certifications & Accreditations</h3>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. AWS Certified Solutions Architect, CKA..."
              value={newCert}
              onChange={(e) => setNewCert(e.target.value)}
            />
            <Button
              variant="secondary"
              size="md"
              type="button"
              onClick={handleAddCert}
              disabled={!newCert.trim()}
            >
              <Plus size={14} />
              <span>Add</span>
            </Button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
            {certifications.map((c, i) => (
              <span key={i} className="cert-pill">
                <span>{c}</span>
                <button
                  type="button"
                  className="chip-remove-btn"
                  onClick={() => handleRemoveCert(i)}
                  aria-label="Remove certification"
                >
                  <Trash2 size={11} />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Wizard Footer Navigation */}
        <div className="portal-wizard-nav">
          <Button
            variant="secondary"
            size="md"
            type="button"
            onClick={() => navigate(`/candidate-portal/${invitationId}/projects`)}
          >
            <ArrowLeft size={14} />
            <span>Back to Projects</span>
          </Button>

          <Button variant="primary" size="md" type="submit">
            <span>Continue to Role Questions</span>
            <ArrowRight size={14} />
          </Button>
        </div>
      </form>
    </div>
  );
};
