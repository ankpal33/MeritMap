import React, { useState } from 'react';
import { Building2, Calendar, MapPin, CheckCircle2, Plus, Edit2, Trash2, Award, FolderGit2 } from 'lucide-react';
import { CandidateExperience, InformationState } from '../../types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface CandidateExperienceProps {
  experiences: CandidateExperience[];
  onUpdateExperiences: (updated: CandidateExperience[]) => void;
  isReadOnly?: boolean;
}

export const CandidateExperienceView: React.FC<CandidateExperienceProps> = ({
  experiences,
  onUpdateExperiences,
  isReadOnly = false
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);

  const getExtractionStateBadge = (state?: InformationState) => {
    switch (state) {
      case 'Extracted':
        return <Badge variant="success">CV Extracted</Badge>;
      case 'Needs review':
        return <Badge variant="warning">Needs Review</Badge>;
      case 'Manual':
        return <Badge variant="info">Recruiter Added</Badge>;
      default:
        return null;
    }
  };

  const handleAddExperience = () => {
    const newExp: CandidateExperience = {
      id: `exp_${Date.now()}`,
      company: 'New Company',
      designation: 'Role Title',
      startDate: '2022',
      endDate: 'Present',
      isCurrent: true,
      location: 'Remote',
      responsibilities: ['Describe key responsibilities and impact.'],
      achievements: [],
      extractionState: 'Manual'
    };
    onUpdateExperiences([newExp, ...experiences]);
    setEditingId(newExp.id);
  };

  const handleDeleteExperience = (id: string) => {
    onUpdateExperiences(experiences.filter((e) => e.id !== id));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card-header" style={{ padding: '1rem 1.25rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <div className="card-title-group">
          <h3 className="card-title" style={{ fontSize: '1.05rem' }}>Verified Employment History</h3>
          <p className="card-subtitle">
            Extracts chronologically organized work history, verified responsibilities, and key project deliveries.
          </p>
        </div>
        {!isReadOnly && (
          <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={handleAddExperience}>
            Add Position
          </Button>
        )}
      </div>

      {experiences.length === 0 ? (
        <div className="card" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
          <p style={{ color: '#64748b' }}>No employment history extracted or recorded.</p>
          {!isReadOnly && (
            <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={handleAddExperience} style={{ marginTop: '1rem' }}>
              Add First Employment Record
            </Button>
          )}
        </div>
      ) : (
        <div className="experience-timeline-container">
          {experiences.map((exp, idx) => (
            <div key={exp.id || idx} className="card experience-item-card">
              <div className="card-body" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
                  <div style={{ display: 'flex', gap: '0.875rem' }}>
                    <div className="experience-company-icon">
                      <Building2 size={18} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                          {exp.designation}
                        </h4>
                        {exp.isCurrent && (
                          <Badge variant="purple">Current Role</Badge>
                        )}
                        {getExtractionStateBadge(exp.extractionState)}
                      </div>

                      <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#334155', marginTop: '2px' }}>
                        {exp.company}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', marginTop: '4px', fontSize: '12px', color: '#64748b' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={13} color="#94a3b8" />
                          <span>{exp.startDate} - {exp.endDate || 'Present'}</span>
                        </div>
                        {exp.location && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <MapPin size={13} color="#94a3b8" />
                            <span>{exp.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isReadOnly && (
                    <button
                      type="button"
                      className="criteria-btn-action delete"
                      onClick={() => handleDeleteExperience(exp.id)}
                      title="Remove record"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                {/* Responsibilities */}
                {exp.responsibilities && exp.responsibilities.length > 0 && (
                  <div style={{ marginTop: '0.875rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                    <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8', fontWeight: 700 }}>
                      Responsibilities & Impact
                    </span>
                    <ul style={{ marginTop: '0.375rem', paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.375rem', fontSize: '13px', color: '#334155' }}>
                      {exp.responsibilities.map((r, i) => (
                        <li key={i} style={{ lineHeight: 1.45 }}>
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Achievements / Projects */}
                {exp.achievements && exp.achievements.length > 0 && (
                  <div style={{ marginTop: '0.625rem', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#065f46', background: '#ecfdf5', padding: '6px 10px', borderRadius: '6px' }}>
                    <Award size={15} color="#10b981" />
                    <span><strong>Key Achievement:</strong> {exp.achievements.join(' • ')}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
