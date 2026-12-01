import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Save,
  CheckCircle2,
  Sparkles,
  Plus,
  ShieldCheck,
  Briefcase,
  Layers,
  FileCheck2,
  AlertTriangle,
  Info
} from 'lucide-react';
import {
  Position,
  EvaluationCriterion,
  EmploymentType,
  WorkplaceType,
  PositionStatus
} from '../../types';
import {
  positionsService,
  suggestedCriteriaCatalog
} from '../../services/positionsService';
import { currentUser } from '../../services/mockData';
import { Button } from '../../components/common/Button';
import { FormField } from '../../components/common/FormField';
import { SkillTagInput } from '../../components/common/SkillTagInput';
import { StepIndicator, StepItem } from '../../components/common/StepIndicator';
import { WeightageMeter } from '../../components/common/WeightageMeter';
import { CriteriaCard } from '../../components/common/CriteriaCard';
import { Badge } from '../../components/common/Badge';

const WIZARD_STEPS: StepItem[] = [
  { id: 1, title: 'Basic Information', subtitle: 'Role & Workspace' },
  { id: 2, title: 'Role Requirements', subtitle: 'Duties & Skills' },
  { id: 3, title: 'Evaluation Framework', subtitle: 'Criteria & Weights' },
  { id: 4, title: 'Review & Publish', subtitle: 'Final Validation' }
];

export const CreatePositionWizard: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);

  const [currentStep, setCurrentStep] = useState(1);
  const [maxAccessibleStep, setMaxAccessibleStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Form State
  const [formData, setFormData] = useState<{
    title: string;
    department: string;
    employmentType: EmploymentType;
    workplaceType: WorkplaceType;
    location: string;
    minExperience: number;
    maxExperience: number;
    vacancies: number;
    hiringManagerName: string;
    hiringManagerEmail: string;
    description: string;
    summary: string;
    responsibilitiesText: string;
    qualificationsText: string;
    preferredQualificationsText: string;
    requiredSkills: string[];
    preferredSkills: string[];
    evaluationCriteria: EvaluationCriterion[];
    status: PositionStatus;
  }>({
    title: '',
    department: 'Engineering',
    employmentType: 'Full-time',
    workplaceType: 'Hybrid',
    location: 'San Francisco, CA (Hybrid)',
    minExperience: 5,
    maxExperience: 9,
    vacancies: 1,
    hiringManagerName: currentUser.name,
    hiringManagerEmail: currentUser.email,
    description: '',
    summary: '',
    responsibilitiesText: '',
    qualificationsText: '',
    preferredQualificationsText: '',
    requiredSkills: ['TypeScript', 'System Design'],
    preferredSkills: ['Distributed Systems'],
    evaluationCriteria: [],
    status: 'Draft'
  });

  // Load existing data if editing
  useEffect(() => {
    if (isEditing && id) {
      const existing = positionsService.getPositionById(id);
      if (existing) {
        setFormData({
          title: existing.title,
          department: existing.department,
          employmentType: existing.employmentType || (existing.type as EmploymentType) || 'Full-time',
          workplaceType: existing.workplaceType || 'Hybrid',
          location: existing.location,
          minExperience: existing.minExperience ?? 5,
          maxExperience: existing.maxExperience ?? 9,
          vacancies: existing.vacancies ?? 1,
          hiringManagerName: existing.hiringManager?.name || currentUser.name,
          hiringManagerEmail: existing.hiringManager?.email || currentUser.email,
          description: existing.description || '',
          summary: existing.summary || '',
          responsibilitiesText: (existing.responsibilities || []).join('\n'),
          qualificationsText: (existing.qualifications || []).join('\n'),
          preferredQualificationsText: (existing.preferredQualifications || []).join('\n'),
          requiredSkills: existing.requiredSkills || [],
          preferredSkills: existing.preferredSkills || [],
          evaluationCriteria: existing.evaluationCriteria || [],
          status: existing.status || 'Draft'
        });
        setMaxAccessibleStep(4);
      } else {
        navigate('/positions');
      }
    } else {
      // Default template evaluation criteria for fresh creation
      const defaults = positionsService.getSuggestedCriteria().slice(0, 4);
      // Calibrate default weights to 100%: 35, 25, 20, 20
      defaults[0].weight = 35;
      defaults[1].weight = 25;
      defaults[2].weight = 20;
      defaults[3].weight = 20;
      setFormData((prev) => ({
        ...prev,
        evaluationCriteria: defaults
      }));
    }
  }, [id, isEditing, navigate]);

  // Total weight calculation
  const totalWeight = formData.evaluationCriteria.reduce(
    (sum, c) => sum + (Number(c.weight) || 0),
    0
  );
  const isWeightValid = totalWeight === 100;

  // Validation per step
  const validateStep = (stepNumber: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (stepNumber === 1) {
      if (!formData.title.trim()) {
        newErrors.title = 'Position title is required';
      }
      if (!formData.department.trim()) {
        newErrors.department = 'Department is required';
      }
      if (formData.minExperience < 0) {
        newErrors.minExperience = 'Min experience cannot be negative';
      }
      if (formData.maxExperience < formData.minExperience) {
        newErrors.maxExperience = 'Max experience must be greater or equal to min experience';
      }
      if (formData.vacancies < 1) {
        newErrors.vacancies = 'Vacancies must be at least 1';
      }
      if (!formData.description.trim()) {
        newErrors.description = 'Position description is required';
      }
    }

    if (stepNumber === 2) {
      if (formData.requiredSkills.length === 0) {
        newErrors.requiredSkills = 'Please provide at least 1 required skill';
      }
    }

    if (stepNumber === 3) {
      if (formData.evaluationCriteria.length === 0) {
        newErrors.evaluationCriteria = 'Please add at least one evaluation criterion';
      } else if (!isWeightValid) {
        newErrors.evaluationCriteria = `Criteria weights must sum to exactly 100% (currently ${totalWeight}%)`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      const next = currentStep + 1;
      setCurrentStep(next);
      if (next > maxAccessibleStep) {
        setMaxAccessibleStep(next);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Evaluation criteria manipulation
  const handleAddCriterion = (templateName?: string) => {
    const template = templateName
      ? suggestedCriteriaCatalog.find((c) => c.name === templateName)
      : undefined;

    const remaining = Math.max(0, 100 - totalWeight);
    const newCriterion: EvaluationCriterion = {
      id: `crit_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name: template?.name || 'Custom Evaluation Dimension',
      description: template?.description || 'Define specific observable behaviors and performance standards.',
      weight: remaining > 0 ? remaining : 10,
      mandatory: template?.mandatory ?? false,
      evidenceGuidance: template?.evidenceGuidance || 'Review candidate work samples, code artifacts, or interview answers.',
      order: formData.evaluationCriteria.length + 1
    };

    setFormData((prev) => ({
      ...prev,
      evaluationCriteria: [...prev.evaluationCriteria, newCriterion]
    }));
  };

  const handleUpdateCriterion = (index: number, updated: EvaluationCriterion) => {
    setFormData((prev) => {
      const copy = [...prev.evaluationCriteria];
      copy[index] = updated;
      return { ...prev, evaluationCriteria: copy };
    });
  };

  const handleDeleteCriterion = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      evaluationCriteria: prev.evaluationCriteria.filter((_, idx) => idx !== index)
    }));
  };

  const handleMoveCriterion = (fromIdx: number, toIdx: number) => {
    setFormData((prev) => {
      const copy = [...prev.evaluationCriteria];
      const item = copy.splice(fromIdx, 1)[0];
      copy.splice(toIdx, 0, item);
      return { ...prev, evaluationCriteria: copy };
    });
  };

  // Submission handler (Draft vs Publish)
  const handleSavePosition = (targetStatus: PositionStatus) => {
    // If publishing, ensure weight is 100%
    if (targetStatus === 'Open' && !isWeightValid) {
      setCurrentStep(3);
      setErrors({
        evaluationCriteria: `Cannot publish position: evaluation criteria weights must total 100% (currently ${totalWeight}%)`
      });
      return;
    }

    if (!validateStep(1)) {
      setCurrentStep(1);
      return;
    }

    const responsibilities = formData.responsibilitiesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const qualifications = formData.qualificationsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const preferredQualifications = formData.preferredQualificationsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const positionPayload = {
      title: formData.title.trim(),
      department: formData.department.trim(),
      employmentType: formData.employmentType,
      workplaceType: formData.workplaceType,
      location: formData.location.trim(),
      minExperience: Number(formData.minExperience),
      maxExperience: Number(formData.maxExperience),
      vacancies: Number(formData.vacancies),
      hiringManager: {
        name: formData.hiringManagerName.trim(),
        email: formData.hiringManagerEmail.trim(),
        avatar: currentUser.avatar
      },
      description: formData.description.trim(),
      summary: formData.summary.trim() || formData.description.trim(),
      responsibilities: responsibilities.length > 0 ? responsibilities : ['Lead engineering initiatives.'],
      qualifications: qualifications.length > 0 ? qualifications : ['Relevant professional experience.'],
      preferredQualifications,
      requiredSkills: formData.requiredSkills,
      preferredSkills: formData.preferredSkills,
      evaluationCriteria: formData.evaluationCriteria,
      status: targetStatus
    };

    if (isEditing && id) {
      positionsService.updatePosition(id, positionPayload);
      navigate(`/positions/${id}`);
    } else {
      const created = positionsService.createPosition(positionPayload);
      navigate(`/positions/${created.id}`);
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '1000px', margin: '0 auto' }}>
      {/* Top Header */}
      <div className="page-header-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
          <button
            type="button"
            className="criteria-btn-action"
            onClick={() => navigate('/positions')}
            title="Back to Positions"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="page-title">
              {isEditing ? `Edit Position: ${formData.title || 'Role'}` : 'Create Job Position'}
            </h1>
            <p className="page-subtitle">
              Define candidate requirements, role scope, and structured evidence evaluation rubrics.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Button
            variant="secondary"
            icon={<Save size={14} />}
            onClick={() => handleSavePosition('Draft')}
          >
            Save as Draft
          </Button>

          {currentStep === 4 && (
            <Button
              variant="primary"
              icon={<CheckCircle2 size={15} />}
              onClick={() => handleSavePosition('Open')}
              disabled={!isWeightValid}
            >
              Publish Position
            </Button>
          )}
        </div>
      </div>

      {/* Wizard Step Indicator */}
      <StepIndicator
        steps={WIZARD_STEPS}
        currentStep={currentStep}
        onStepClick={(step) => {
          if (step <= maxAccessibleStep) {
            setCurrentStep(step);
          }
        }}
        maxAccessibleStep={maxAccessibleStep}
      />

      {/* =========================================================================
          STEP 1: BASIC INFORMATION
          ========================================================================= */}
      {currentStep === 1 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title-group">
              <h3 className="card-title">Step 1: Basic Role Information</h3>
              <p className="card-subtitle">
                Core position metadata, department placement, and location parameters.
              </p>
            </div>
          </div>

          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Title & Department */}
            <div className="form-grid-2">
              <FormField label="Position Title" required error={errors.title}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Senior Frontend Platform Architect"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </FormField>

              <FormField label="Department" required error={errors.department}>
                <select
                  className="form-select"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                >
                  <option value="Core Infrastructure">Core Infrastructure</option>
                  <option value="Applied AI & Reasoning">Applied AI & Reasoning</option>
                  <option value="Product Experience">Product Experience</option>
                  <option value="Web Foundations">Web Foundations</option>
                  <option value="Enterprise Platform">Enterprise Platform</option>
                  <option value="Security & Compliance">Security & Compliance</option>
                  <option value="Talent & Operations">Talent & Operations</option>
                </select>
              </FormField>
            </div>

            {/* Employment Type, Workplace Type & Location */}
            <div className="form-grid-3">
              <FormField label="Employment Type">
                <select
                  className="form-select"
                  value={formData.employmentType}
                  onChange={(e) =>
                    setFormData({ ...formData, employmentType: e.target.value as EmploymentType })
                  }
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                </select>
              </FormField>

              <FormField label="Workplace Type">
                <select
                  className="form-select"
                  value={formData.workplaceType}
                  onChange={(e) =>
                    setFormData({ ...formData, workplaceType: e.target.value as WorkplaceType })
                  }
                >
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                  <option value="On-site">On-site</option>
                </select>
              </FormField>

              <FormField label="Location">
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. San Francisco, CA / Remote"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </FormField>
            </div>

            {/* Experience Range & Vacancies */}
            <div className="form-grid-3">
              <FormField label="Min Experience (Years)" error={errors.minExperience}>
                <input
                  type="number"
                  min={0}
                  max={30}
                  className="form-input"
                  value={formData.minExperience}
                  onChange={(e) =>
                    setFormData({ ...formData, minExperience: parseInt(e.target.value, 10) || 0 })
                  }
                />
              </FormField>

              <FormField label="Max Experience (Years)" error={errors.maxExperience}>
                <input
                  type="number"
                  min={formData.minExperience}
                  max={40}
                  className="form-input"
                  value={formData.maxExperience}
                  onChange={(e) =>
                    setFormData({ ...formData, maxExperience: parseInt(e.target.value, 10) || 0 })
                  }
                />
              </FormField>

              <FormField label="Open Vacancies" error={errors.vacancies}>
                <input
                  type="number"
                  min={1}
                  max={50}
                  className="form-input"
                  value={formData.vacancies}
                  onChange={(e) =>
                    setFormData({ ...formData, vacancies: parseInt(e.target.value, 10) || 1 })
                  }
                />
              </FormField>
            </div>

            {/* Hiring Manager */}
            <div className="form-grid-2">
              <FormField label="Hiring Manager Name">
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Alex Morgan"
                  value={formData.hiringManagerName}
                  onChange={(e) => setFormData({ ...formData, hiringManagerName: e.target.value })}
                />
              </FormField>

              <FormField label="Hiring Manager Email">
                <input
                  type="email"
                  className="form-input"
                  placeholder="e.g. alex.morgan@acmetech.io"
                  value={formData.hiringManagerEmail}
                  onChange={(e) => setFormData({ ...formData, hiringManagerEmail: e.target.value })}
                />
              </FormField>
            </div>

            {/* Description */}
            <FormField
              label="Position Description & Purpose"
              required
              helperText="Brief overview of the mission and scope"
              error={errors.description}
            >
              <textarea
                className="form-textarea"
                rows={4}
                placeholder="Describe the overarching mission and why this role is critical to company success..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </FormField>
          </div>

          <div className="card-footer" style={{ justifyContent: 'flex-end' }}>
            <Button variant="primary" icon={<ArrowRight size={15} />} iconPosition="right" onClick={handleNextStep}>
              Next: Role Requirements
            </Button>
          </div>
        </div>
      )}

      {/* =========================================================================
          STEP 2: ROLE REQUIREMENTS
          ========================================================================= */}
      {currentStep === 2 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title-group">
              <h3 className="card-title">Step 2: Role Requirements & Competency Skills</h3>
              <p className="card-subtitle">
                Specify responsibilities, required qualifications, and dynamic skill tags.
              </p>
            </div>
          </div>

          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Job Summary */}
            <FormField label="Executive Role Summary" helperText="1-2 sentences summarizing expectations">
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Senior technical leadership driving web platform foundations and state architecture."
                value={formData.summary}
                onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              />
            </FormField>

            {/* Key Responsibilities */}
            <FormField
              label="Key Responsibilities (One per line)"
              helperText="Enter each core duty on a new line"
            >
              <textarea
                className="form-textarea"
                rows={4}
                placeholder={`Design and scale modular frontend architectures.\nPartner with design and product leads on technical feasibility.\nOptimize client bundle size and Core Web Vitals.`}
                value={formData.responsibilitiesText}
                onChange={(e) => setFormData({ ...formData, responsibilitiesText: e.target.value })}
              />
            </FormField>

            {/* Required Qualifications */}
            <FormField
              label="Required Qualifications (One per line)"
              helperText="Minimum non-negotiable professional achievements"
            >
              <textarea
                className="form-textarea"
                rows={3}
                placeholder={`5+ years building production applications with modern TypeScript & React.\nDemonstrated mastery of distributed state caching and web performance.\nStrong technical writing and RFC collaboration experience.`}
                value={formData.qualificationsText}
                onChange={(e) => setFormData({ ...formData, qualificationsText: e.target.value })}
              />
            </FormField>

            {/* Preferred Qualifications */}
            <FormField
              label="Preferred / Bonus Qualifications (One per line)"
              helperText="Nice-to-have capabilities that elevate candidate ranking"
            >
              <textarea
                className="form-textarea"
                rows={2}
                placeholder={`Prior experience building custom bundlers, CLI tooling, or AST codemods.\nContributions to major open-source web ecosystems.`}
                value={formData.preferredQualificationsText}
                onChange={(e) => setFormData({ ...formData, preferredQualificationsText: e.target.value })}
              />
            </FormField>

            {/* Required Skills Tags */}
            <FormField
              label="Required Skills"
              required
              helperText="Type skill and press Enter or comma"
              error={errors.requiredSkills}
            >
              <SkillTagInput
                skills={formData.requiredSkills}
                onChange={(skills) => setFormData({ ...formData, requiredSkills: skills })}
                suggestedSkills={['TypeScript', 'React 19', 'GraphQL', 'System Design', 'Web Vitals', 'Node.js', 'Go', 'Kubernetes']}
              />
            </FormField>

            {/* Preferred Skills Tags */}
            <FormField
              label="Preferred Skills (Bonus)"
              helperText="Type bonus skill and press Enter or comma"
            >
              <SkillTagInput
                skills={formData.preferredSkills}
                onChange={(skills) => setFormData({ ...formData, preferredSkills: skills })}
                suggestedSkills={['eBPF', 'Rust', 'Docker', 'WebSockets', 'Tailwind', 'Next.js', 'Micro-frontends']}
              />
            </FormField>
          </div>

          <div className="card-footer" style={{ justifyContent: 'space-between' }}>
            <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={handlePrevStep}>
              Back
            </Button>
            <Button variant="primary" icon={<ArrowRight size={15} />} iconPosition="right" onClick={handleNextStep}>
              Next: Evaluation Framework
            </Button>
          </div>
        </div>
      )}

      {/* =========================================================================
          STEP 3: EVALUATION FRAMEWORK
          ========================================================================= */}
      {currentStep === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Ethics & Bias Protection Notice */}
          <div
            style={{
              padding: '1rem 1.25rem',
              borderRadius: '12px',
              background: '#eef2ff',
              border: '1px solid #c7d2fe',
              display: 'flex',
              gap: '0.875rem',
              alignItems: 'flex-start'
            }}
          >
            <ShieldCheck size={22} color="#6366f1" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#3730a3' }}>
                MeritMap Evidence-Based Evaluation Standard
              </div>
              <p style={{ fontSize: '12px', color: '#4338ca', marginTop: '3px', lineHeight: 1.5 }}>
                Structured rubrics enforce hiring on merit. Weights must sum to exactly 100%. Protected personal attributes (age, gender, religion, ethnicity, marital status) are excluded from scoring rubrics by design.
              </p>
            </div>
          </div>

          {/* Dynamic Weightage Meter Progress */}
          <WeightageMeter criteria={formData.evaluationCriteria} />

          {/* Error Banner if invalid weight */}
          {errors.evaluationCriteria && (
            <div
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <AlertTriangle size={16} />
              <span>{errors.evaluationCriteria}</span>
            </div>
          )}

          {/* Criteria Cards List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {formData.evaluationCriteria.map((criterion, idx) => (
              <CriteriaCard
                key={criterion.id || idx}
                criterion={criterion}
                index={idx}
                totalCount={formData.evaluationCriteria.length}
                onUpdate={(updated) => handleUpdateCriterion(idx, updated)}
                onDelete={() => handleDeleteCriterion(idx)}
                onMoveUp={() => handleMoveCriterion(idx, idx - 1)}
                onMoveDown={() => handleMoveCriterion(idx, idx + 1)}
              />
            ))}
          </div>

          {/* Add Criteria & Suggested Catalog */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>
                  Quick Add Suggested Criteria:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                  {suggestedCriteriaCatalog.map((sug) => {
                    const alreadyAdded = formData.evaluationCriteria.some(
                      (c) => c.name.toLowerCase() === sug.name.toLowerCase()
                    );
                    return (
                      <button
                        key={sug.name}
                        type="button"
                        disabled={alreadyAdded}
                        className="skill-suggestion-pill"
                        style={alreadyAdded ? { opacity: 0.5, cursor: 'default' } : undefined}
                        onClick={() => handleAddCriterion(sug.name)}
                      >
                        <Plus size={12} />
                        <span>{sug.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                variant="secondary"
                icon={<Plus size={15} />}
                onClick={() => handleAddCriterion()}
              >
                Add Custom Criterion
              </Button>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="card" style={{ padding: '1rem 1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={handlePrevStep}>
                Back: Requirements
              </Button>
              <Button
                variant="primary"
                icon={<ArrowRight size={15} />}
                iconPosition="right"
                onClick={handleNextStep}
                disabled={!isWeightValid || formData.evaluationCriteria.length === 0}
              >
                Next: Review & Publish
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          STEP 4: REVIEW & PUBLISH
          ========================================================================= */}
      {currentStep === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Status banner */}
          <div
            style={{
              padding: '1.25rem',
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Badge variant="purple" dot>
                  Ready for Activation
                </Badge>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Total 100% Weightage Calibrated
                </span>
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '4px', color: '#0f172a' }}>
                {formData.title}
              </h2>
              <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>
                {formData.department} • {formData.employmentType} • {formData.location} • {formData.minExperience}-{formData.maxExperience} yrs exp
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Button variant="secondary" icon={<Save size={14} />} onClick={() => handleSavePosition('Draft')}>
                Save as Draft
              </Button>
              <Button
                variant="primary"
                icon={<CheckCircle2 size={16} />}
                onClick={() => handleSavePosition('Open')}
                disabled={!isWeightValid}
              >
                Publish Position
              </Button>
            </div>
          </div>

          {/* Visual Distribution */}
          <WeightageMeter criteria={formData.evaluationCriteria} />

          {/* Review Grid: Basic Info & Requirements */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
            {/* Position Summary Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ fontSize: '1rem' }}>Position Information</h3>
                <Button variant="subtle" size="sm" onClick={() => setCurrentStep(1)}>
                  Edit
                </Button>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '13px' }}>
                <div>
                  <strong style={{ color: '#0f172a' }}>Mission & Purpose:</strong>
                  <p style={{ color: '#475569', marginTop: '2px' }}>{formData.description}</p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
                  <div>
                    <span style={{ color: '#94a3b8' }}>Vacancies:</span>{' '}
                    <strong style={{ color: '#0f172a' }}>{formData.vacancies}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#94a3b8' }}>Workplace:</span>{' '}
                    <strong style={{ color: '#0f172a' }}>{formData.workplaceType}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#94a3b8' }}>Hiring Manager:</span>{' '}
                    <strong style={{ color: '#0f172a' }}>{formData.hiringManagerName}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#94a3b8' }}>Experience:</span>{' '}
                    <strong style={{ color: '#0f172a' }}>{formData.minExperience}-{formData.maxExperience} yrs</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Skills & Requirements Summary */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ fontSize: '1rem' }}>Requirements & Skills</h3>
                <Button variant="subtle" size="sm" onClick={() => setCurrentStep(2)}>
                  Edit
                </Button>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Required Skills:</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                    {formData.requiredSkills.map((s, i) => (
                      <span key={i} className="skill-chip">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {formData.preferredSkills.length > 0 && (
                  <div>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Preferred Skills:</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                      {formData.preferredSkills.map((s, i) => (
                        <span key={i} className="skill-chip" style={{ background: '#f1f5f9', borderColor: '#e2e8f0', color: '#475569' }}>
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Evaluation Criteria Review Table */}
          <div className="card">
            <div className="card-header">
              <div className="card-title-group">
                <h3 className="card-title">Evaluation Framework Rubric</h3>
                <p className="card-subtitle">Evidence markers configured for interview loops</p>
              </div>
              <Button variant="subtle" size="sm" onClick={() => setCurrentStep(3)}>
                Edit Criteria
              </Button>
            </div>

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Criterion Name</th>
                    <th>Weight</th>
                    <th>Type</th>
                    <th>Evidence Guidance</th>
                  </tr>
                </thead>
                <tbody>
                  {formData.evaluationCriteria.map((c, i) => (
                    <tr key={c.id || i}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{c.name}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>{c.description}</div>
                      </td>
                      <td>
                        <strong style={{ fontSize: '14px', color: '#6366f1' }}>{c.weight}%</strong>
                      </td>
                      <td>
                        {c.mandatory ? (
                          <Badge variant="danger" dot>Mandatory</Badge>
                        ) : (
                          <Badge variant="neutral">Scored</Badge>
                        )}
                      </td>
                      <td>
                        <span style={{ fontSize: '12px', color: '#475569' }}>
                          {c.evidenceGuidance || 'Standard scorecard'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Action Footer */}
          <div className="card" style={{ padding: '1rem 1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={handlePrevStep}>
                Back: Evaluation Framework
              </Button>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <Button variant="secondary" icon={<Save size={14} />} onClick={() => handleSavePosition('Draft')}>
                  Save as Draft
                </Button>
                <Button
                  variant="primary"
                  icon={<CheckCircle2 size={16} />}
                  onClick={() => handleSavePosition('Open')}
                  disabled={!isWeightValid}
                >
                  Publish Position
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreatePositionWizard;
