import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, MapPin, Briefcase, Globe, ArrowRight, ArrowLeft, Save, Sparkles, Check } from 'lucide-react';
import { candidatePortalService } from '../../services/portal/candidatePortalService';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { positionsService } from '../../services/positionsService';
import { CandidateProfileSubmission } from '../../types';
import { Button } from '../../components/common/Button';

export const CandidatePortalProfilePage: React.FC = () => {
  const { invitationId } = useParams<{ invitationId: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState<CandidateProfileSubmission | null>(null);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    location: '',
    currentDesignation: '',
    totalExperience: 0,
    professionalSummary: '',
    linkedInUrl: '',
    portfolioUrl: ''
  });

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!invitationId) return;
    const inv = candidateInvitationService.getInvitationById(invitationId);
    if (!inv) {
      navigate('/dashboard');
      return;
    }
    const pos = positionsService.getPositionById(inv.positionId);
    if (!pos) return;

    const sub = candidatePortalService.getOrCreateSubmission(inv, pos);
    setSubmission(sub);
    setFormData({
      fullName: sub.personalDetails.fullName || '',
      email: sub.personalDetails.email || '',
      phone: sub.personalDetails.phone || '',
      location: sub.personalDetails.location || '',
      currentDesignation: sub.personalDetails.currentDesignation || '',
      totalExperience: sub.personalDetails.totalExperience || 0,
      professionalSummary: sub.personalDetails.professionalSummary || '',
      linkedInUrl: sub.personalDetails.linkedInUrl || '',
      portfolioUrl: sub.personalDetails.portfolioUrl || ''
    });
  }, [invitationId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleFieldChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    if (submission) {
      const orig = submission.provenanceMap[field]?.originalExtractedValue;
      const isEdited = orig !== undefined && orig !== value;
      (submission.personalDetails as Record<string, any>)[field] = value;
      submission.provenanceMap[field] = {
        fieldKey: field,
        source: isEdited ? 'candidate_edited' : submission.provenanceMap[field]?.source || 'candidate_provided',
        originalExtractedValue: orig,
        currentValue: value,
        lastUpdated: new Date().toISOString(),
        reviewStatus: 'Pending'
      };
    }
  };

  const handleSaveDraft = () => {
    if (!submission) return;
    candidatePortalService.saveDraft(submission);
    showToast('Draft saved successfully.');
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submission) return;
    candidatePortalService.saveDraft(submission);
    navigate(`/candidate-portal/${invitationId}/experience`);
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
          <span className="step-count-pill">Step 1 of 6</span>
          <h2 className="portal-page-title">Personal & Professional Details</h2>
          <p className="portal-page-subtitle">
            Confirm your contact information, current title, and professional summary.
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
        <div className="portal-form-card">
          <div className="form-grid-2">
            <div className="form-field-group">
              <label className="form-field-label">
                Full Name <span className="form-field-required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                required
                value={formData.fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
              />
            </div>

            <div className="form-field-group">
              <label className="form-field-label">
                Email Address <span className="form-field-required">*</span>
              </label>
              <input
                type="email"
                className="form-input"
                required
                value={formData.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid-3" style={{ marginTop: '1.25rem' }}>
            <div className="form-field-group">
              <label className="form-field-label">Phone Number</label>
              <input
                type="tel"
                className="form-input"
                placeholder="+1 (555) 000-0000"
                value={formData.phone}
                onChange={(e) => handleFieldChange('phone', e.target.value)}
              />
            </div>

            <div className="form-field-group">
              <label className="form-field-label">Location (City, Country)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. San Francisco, CA"
                value={formData.location}
                onChange={(e) => handleFieldChange('location', e.target.value)}
              />
            </div>

            <div className="form-field-group">
              <label className="form-field-label">Total Experience (Years)</label>
              <input
                type="number"
                min={0}
                max={50}
                className="form-input"
                value={formData.totalExperience}
                onChange={(e) => handleFieldChange('totalExperience', parseInt(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="form-field-group" style={{ marginTop: '1.25rem' }}>
            <label className="form-field-label">
              Current / Target Designation <span className="form-field-required">*</span>
            </label>
            <input
              type="text"
              className="form-input"
              required
              placeholder="e.g. Senior Frontend Architect"
              value={formData.currentDesignation}
              onChange={(e) => handleFieldChange('currentDesignation', e.target.value)}
            />
          </div>

          <div className="form-field-group" style={{ marginTop: '1.25rem' }}>
            <div className="form-field-label-row">
              <label className="form-field-label">
                Professional Summary & Career Highlights
              </label>
              <span className="provenance-tag">
                {submission.provenanceMap.professionalSummary?.source === 'cv_extracted'
                  ? 'Extracted from CV'
                  : 'Candidate-Provided'}
              </span>
            </div>
            <textarea
              className="form-textarea"
              rows={4}
              placeholder="Briefly highlight your core technical strengths, architecture focus, and career scope..."
              value={formData.professionalSummary}
              onChange={(e) => handleFieldChange('professionalSummary', e.target.value)}
            />
          </div>

          <div className="form-grid-2" style={{ marginTop: '1.25rem' }}>
            <div className="form-field-group">
              <label className="form-field-label">LinkedIn Profile URL</label>
              <input
                type="url"
                className="form-input"
                placeholder="https://linkedin.com/in/username"
                value={formData.linkedInUrl}
                onChange={(e) => handleFieldChange('linkedInUrl', e.target.value)}
              />
            </div>

            <div className="form-field-group">
              <label className="form-field-label">Portfolio / GitHub / Website</label>
              <input
                type="url"
                className="form-input"
                placeholder="https://github.com/username"
                value={formData.portfolioUrl}
                onChange={(e) => handleFieldChange('portfolioUrl', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Wizard Footer Navigation */}
        <div className="portal-wizard-nav">
          <Button
            variant="secondary"
            size="md"
            type="button"
            onClick={() => navigate(`/candidate-portal/${invitationId}`)}
          >
            <ArrowLeft size={14} />
            <span>Back to Start</span>
          </Button>

          <Button variant="primary" size="md" type="submit">
            <span>Continue to Experience</span>
            <ArrowRight size={14} />
          </Button>
        </div>
      </form>
    </div>
  );
};
