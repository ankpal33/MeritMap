import React, { useState } from 'react';
import { GraduationCap, Award, Cpu, Wrench, MessageSquare, Plus, X } from 'lucide-react';
import { CandidateSkill, CandidateEducation, SkillCategory } from '../../types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface CandidateSkillsProps {
  skills: CandidateSkill[];
  education: CandidateEducation[];
  certifications: string[];
  onUpdateSkills: (skills: CandidateSkill[]) => void;
  onUpdateEducation: (edu: CandidateEducation[]) => void;
  onUpdateCertifications: (certs: string[]) => void;
  isReadOnly?: boolean;
}

export const CandidateSkillsView: React.FC<CandidateSkillsProps> = ({
  skills,
  education,
  certifications,
  onUpdateSkills,
  onUpdateEducation,
  onUpdateCertifications,
  isReadOnly = false
}) => {
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState<SkillCategory>('Technical');
  const [newCertName, setNewCertName] = useState('');

  const handleAddSkill = () => {
    if (!newSkillName.trim()) return;
    const newSkill: CandidateSkill = {
      id: `sk_man_${Date.now()}`,
      name: newSkillName.trim(),
      category: newSkillCategory,
      source: 'Recruiter Added',
      verificationStatus: 'Verified'
    };
    onUpdateSkills([...skills, newSkill]);
    setNewSkillName('');
  };

  const handleRemoveSkill = (idToRemove: string) => {
    onUpdateSkills(skills.filter((s) => s.id !== idToRemove));
  };

  const handleAddCert = () => {
    if (!newCertName.trim()) return;
    onUpdateCertifications([...certifications, newCertName.trim()]);
    setNewCertName('');
  };

  const handleRemoveCert = (index: number) => {
    onUpdateCertifications(certifications.filter((_, idx) => idx !== index));
  };

  const technicalSkills = skills.filter((s) => s.category === 'Technical');
  const toolsSkills = skills.filter((s) => s.category === 'Tools & Frameworks');
  const softSkills = skills.filter((s) => s.category === 'Soft Skills');
  const domainSkills = skills.filter((s) => s.category === 'Domain');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* =========================================================================
          SKILLS BREAKDOWN BY CATEGORY
          ========================================================================= */}
      <div className="card">
        <div className="card-header">
          <div className="card-title-group">
            <h3 className="card-title">Skills & Competencies</h3>
            <p className="card-subtitle">
              Extracted from CV work history or added during recruiter verification.
            </p>
          </div>
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Technical Skills */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              <Cpu size={15} color="#6366f1" />
              <span>CORE TECHNICAL SKILLS ({technicalSkills.length})</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {technicalSkills.map((sk) => (
                <span key={sk.id} className="skill-chip">
                  <span>{sk.name}</span>
                  {sk.source === 'CV Extracted' ? (
                    <span style={{ fontSize: '9px', opacity: 0.7 }}>[CV]</span>
                  ) : (
                    <span style={{ fontSize: '9px', color: '#10b981' }}>[Verified]</span>
                  )}
                  {!isReadOnly && (
                    <button type="button" className="skill-chip-remove-btn" onClick={() => handleRemoveSkill(sk.id)}>
                      <X size={11} />
                    </button>
                  )}
                </span>
              ))}
              {technicalSkills.length === 0 && (
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>None recorded</span>
              )}
            </div>
          </div>

          {/* Tools & Frameworks */}
          <div style={{ paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              <Wrench size={15} color="#0284c7" />
              <span>TOOLS & FRAMEWORKS ({toolsSkills.length})</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {toolsSkills.map((sk) => (
                <span key={sk.id} className="skill-chip" style={{ background: '#f0f9ff', borderColor: '#bae6fd', color: '#0369a1' }}>
                  <span>{sk.name}</span>
                  {!isReadOnly && (
                    <button type="button" className="skill-chip-remove-btn" onClick={() => handleRemoveSkill(sk.id)}>
                      <X size={11} />
                    </button>
                  )}
                </span>
              ))}
              {toolsSkills.length === 0 && (
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>None recorded</span>
              )}
            </div>
          </div>

          {/* Domain Knowledge */}
          {domainSkills.length > 0 && (
            <div style={{ paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                <Award size={15} color="#8b5cf6" />
                <span>DOMAIN COMPETENCIES ({domainSkills.length})</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {domainSkills.map((sk) => (
                  <span key={sk.id} className="skill-chip" style={{ background: '#f5f3ff', borderColor: '#ddd6fe', color: '#6d28d9' }}>
                    <span>{sk.name}</span>
                    {!isReadOnly && (
                      <button type="button" className="skill-chip-remove-btn" onClick={() => handleRemoveSkill(sk.id)}>
                        <X size={11} />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Add Skill Form */}
          {!isReadOnly && (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px dashed #e2e8f0', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Add skill..."
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
                className="form-input"
                style={{ width: '220px', height: '34px' }}
              />
              <select
                value={newSkillCategory}
                onChange={(e) => setNewSkillCategory(e.target.value as SkillCategory)}
                className="form-select"
                style={{ width: '160px', height: '34px' }}
              >
                <option value="Technical">Technical</option>
                <option value="Tools & Frameworks">Tools & Frameworks</option>
                <option value="Domain">Domain</option>
                <option value="Soft Skills">Soft Skills</option>
              </select>
              <Button variant="secondary" size="sm" icon={<Plus size={13} />} onClick={handleAddSkill}>
                Add Skill
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          EDUCATION & CERTIFICATIONS GRID
          ========================================================================= */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
        {/* Education Card */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <GraduationCap size={16} color="#6366f1" />
              <span>Education</span>
            </h3>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {education.map((edu, idx) => (
              <div key={edu.id || idx} style={{ padding: '0.75rem', background: '#fafbfc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '13.5px' }}>
                  {edu.qualification} in {edu.specialization}
                </div>
                <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '2px' }}>
                  {edu.institution}
                </div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
                  Graduated {edu.graduationYear || 'N/A'}
                </div>
              </div>
            ))}
            {education.length === 0 && (
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>No education records extracted</span>
            )}
          </div>
        </div>

        {/* Certifications Card */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Award size={16} color="#10b981" />
              <span>Certifications & Credentials</span>
            </h3>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {certifications.map((cert, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.625rem 0.75rem', background: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#065f46', fontWeight: 600 }}>
                  <Award size={14} color="#10b981" />
                  <span>{cert}</span>
                </div>
                {!isReadOnly && (
                  <button type="button" className="criteria-btn-action delete" onClick={() => handleRemoveCert(idx)}>
                    <X size={12} />
                  </button>
                )}
              </div>
            ))}
            {certifications.length === 0 && (
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>No certifications extracted from document</span>
            )}

            {!isReadOnly && (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                <input
                  type="text"
                  placeholder="Add certification..."
                  value={newCertName}
                  onChange={(e) => setNewCertName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCert()}
                  className="form-input"
                  style={{ height: '32px', fontSize: '12px' }}
                />
                <Button variant="secondary" size="sm" onClick={handleAddCert}>
                  Add
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
