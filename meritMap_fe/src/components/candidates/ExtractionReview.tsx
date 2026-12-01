import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Edit2,
  Check,
  Info,
  User,
  Briefcase,
  GraduationCap,
  Sparkles
} from 'lucide-react';
import { Candidate, InformationState } from '../../types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface ExtractionReviewProps {
  candidate: Candidate;
  onConfirmVerification: (updatedCandidate: Partial<Candidate>) => void;
  isReadOnly?: boolean;
}

export const ExtractionReview: React.FC<ExtractionReviewProps> = ({
  candidate,
  onConfirmVerification,
  isReadOnly = false
}) => {
  const [formData, setFormData] = useState({
    fullName: candidate.fullName,
    email: candidate.email,
    phone: candidate.phone,
    designation: candidate.designation,
    currentCompany: candidate.currentCompany,
    totalExperience: candidate.totalExperience,
    location: candidate.location,
    summary: candidate.extractedProfile?.summary || ''
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  const getStatusIndicator = (state?: InformationState) => {
    switch (state) {
      case 'Extracted':
        return (
          <span style={{ fontSize: '11px', color: '#065f46', background: '#ecfdf5', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
            Extracted from CV
          </span>
        );
      case 'Needs review':
        return (
          <span style={{ fontSize: '11px', color: '#92400e', background: '#fffbeb', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
            Needs Recruiter Review
          </span>
        );
      case 'Not provided':
      default:
        return (
          <span style={{ fontSize: '11px', color: '#64748b', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontWeight: 500 }}>
            Not in document
          </span>
        );
    }
  };

  const handleSaveAndVerify = () => {
    onConfirmVerification({
      fullName: formData.fullName.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      designation: formData.designation.trim(),
      currentCompany: formData.currentCompany.trim(),
      totalExperience: Number(formData.totalExperience),
      location: formData.location.trim(),
      verificationStatus: 'Verified'
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Verification Notice */}
      <div
        style={{
          padding: '1.25rem',
          background: '#eef2ff',
          border: '1px solid #c7d2fe',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', gap: '0.875rem', alignItems: 'center' }}>
          <ShieldCheck size={24} color="#6366f1" />
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#3730a3' }}>
              Document Extraction Review & Human Verification
            </div>
            <p style={{ fontSize: '12.5px', color: '#4338ca', marginTop: '2px' }}>
              Confirm that extracted skills and work history match the candidate's original document.
            </p>
          </div>
        </div>

        {!isReadOnly && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {savedSuccess && (
              <span style={{ fontSize: '12.5px', color: '#10b981', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Check size={15} /> Verified & Saved
              </span>
            )}
            <Button
              variant="primary"
              icon={<CheckCircle2 size={15} />}
              onClick={handleSaveAndVerify}
            >
              Confirm & Verify Dossier
            </Button>
          </div>
        )}
      </div>

      {/* Review Fields Form */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title" style={{ fontSize: '1rem' }}>Extracted Metadata Calibration</h3>
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="form-grid-2">
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-field-label">Full Candidate Name</label>
                {getStatusIndicator(candidate.extractedProfile?.extractionStates?.summary || 'Extracted')}
              </div>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="form-input"
                disabled={isReadOnly}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-field-label">Email Address</label>
                {getStatusIndicator('Extracted')}
              </div>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="form-input"
                disabled={isReadOnly}
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-field-label">Current Designation</label>
                {getStatusIndicator('Extracted')}
              </div>
              <input
                type="text"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                className="form-input"
                disabled={isReadOnly}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-field-label">Current / Last Company</label>
                {getStatusIndicator('Extracted')}
              </div>
              <input
                type="text"
                value={formData.currentCompany}
                onChange={(e) => setFormData({ ...formData, currentCompany: e.target.value })}
                className="form-input"
                disabled={isReadOnly}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-field-label">Total Experience (Years)</label>
                {getStatusIndicator('Extracted')}
              </div>
              <input
                type="number"
                min={0}
                max={40}
                value={formData.totalExperience}
                onChange={(e) => setFormData({ ...formData, totalExperience: parseInt(e.target.value, 10) || 0 })}
                className="form-input"
                disabled={isReadOnly}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-field-label">Location</label>
                {getStatusIndicator('Extracted')}
              </div>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="form-input"
                disabled={isReadOnly}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="form-field-label">Phone Number</label>
                {getStatusIndicator(candidate.phone ? 'Extracted' : 'Not provided')}
              </div>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="form-input"
                placeholder="+1 (555) 000-0000"
                disabled={isReadOnly}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
