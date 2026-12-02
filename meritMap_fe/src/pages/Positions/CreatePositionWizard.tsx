import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Save,
  CheckCircle2,
  Sparkles,
  Plus,
  Trash2,
  AlertTriangle,
  Info,
  ShieldAlert,
  Percent,
} from 'lucide-react';
import { useOrganizations } from '../../organization/useOrganizations';
import {
  positionsApi,
  SUGGESTED_DEPARTMENTS,
  EMPLOYMENT_TYPES,
  WORKPLACE_TYPES,
  CRITERIA_CATEGORIES,
  type EmploymentType,
  type WorkplaceType,
  type PositionStatus,
  type PositionCriteria,
  type PositionCriteriaInput,
  type CriteriaCategory,
  type PositionWithCriteria,
} from '../../services/api/positionsApi';
import { isApiError } from '../../services/api/apiErrors';
import { Button } from '../../components/common/Button';
import { FormField } from '../../components/common/FormField';
import { SkillTagInput } from '../../components/common/SkillTagInput';
import { StepIndicator, StepItem } from '../../components/common/StepIndicator';
import { WeightageMeter } from '../../components/common/WeightageMeter';
import { Badge } from '../../components/common/Badge';

const WIZARD_STEPS: StepItem[] = [
  { id: 1, title: 'Basic Information', subtitle: 'Role & Workspace' },
  { id: 2, title: 'Role Requirements', subtitle: 'Duties & Skills' },
  { id: 3, title: 'Evaluation Framework', subtitle: 'Criteria & Weights' },
  { id: 4, title: 'Review & Publish', subtitle: 'Final Validation' },
];

export interface WizardCriterion {
  readonly id: string;
  name: string;
  description: string;
  weight: number;
  category: CriteriaCategory;
  evaluationGuide: string;
}

const DEFAULT_SUGGESTED_TEMPLATES: readonly Omit<WizardCriterion, 'id'>[] = [
  {
    name: 'Technical Mastery',
    description: 'Demonstrated proficiency in core frameworks, architecture patterns, and clean code.',
    weight: 35,
    category: 'technical',
    evaluationGuide: 'Code reviews, architectural whiteboarding, and practical coding exercises.',
  },
  {
    name: 'Problem Solving & Reasoning',
    description: 'Deconstructs complex problems, considers edge cases, and explains system tradeoffs.',
    weight: 25,
    category: 'technical',
    evaluationGuide: 'Live troubleshooting scenarios and tradeoff discussions.',
  },
  {
    name: 'Communication & Team Alignment',
    description: 'Clear, concise verbal and written technical communication across teams.',
    weight: 20,
    category: 'behavioral',
    evaluationGuide: 'Cross-functional scenario questions and design doc walkthroughs.',
  },
  {
    name: 'Domain & System Knowledge',
    description: 'Understanding of domain-specific scale, reliability, and security practices.',
    weight: 20,
    category: 'domain',
    evaluationGuide: 'Past project impact discussions and architectural depth review.',
  },
];

export const CreatePositionWizard: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);

  const { selectedOrganization } = useOrganizations();
  const organizationId = selectedOrganization?.id ?? null;
  const role = selectedOrganization?.role ?? null;

  const canMutate = role === 'owner' || role === 'admin' || role === 'recruiter';

  const [currentStep, setCurrentStep] = useState(1);
  const [maxAccessibleStep, setMaxAccessibleStep] = useState(1);
  const [loadingInitial, setLoadingInitial] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [conflictError, setConflictError] = useState<string | null>(null);

  // Loaded position record for edit tracking
  const [loadedPosition, setLoadedPosition] = useState<PositionWithCriteria | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [deptSelection, setDeptSelection] = useState<string>('Engineering');
  const [customDept, setCustomDept] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full-time');
  const [workplaceType, setWorkplaceType] = useState<WorkplaceType>('Hybrid');
  const [location, setLocation] = useState('Remote');
  const [minExperience, setMinExperience] = useState<number>(3);
  const [maxExperience, setMaxExperience] = useState<number>(8);
  const [vacancies, setVacancies] = useState<number>(1);
  const [hiringManagerName, setHiringManagerName] = useState('');
  const [description, setDescription] = useState('');
  const [summary, setSummary] = useState('');
  const [responsibilitiesText, setResponsibilitiesText] = useState('');
  const [qualificationsText, setQualificationsText] = useState('');
  const [preferredQualificationsText, setPreferredQualificationsText] = useState('');
  const [requiredSkills, setRequiredSkills] = useState<string[]>(['TypeScript']);
  const [preferredSkills, setPreferredSkills] = useState<string[]>([]);
  const [criteria, setCriteria] = useState<WizardCriterion[]>([]);

  // Load existing data if editing
  useEffect(() => {
    if (!isEditing || !id || !organizationId) {
      if (!isEditing) {
        // Defaults for fresh creation
        setCriteria(
          DEFAULT_SUGGESTED_TEMPLATES.map((t, i) => ({
            ...t,
            id: `crit_new_${i}`,
          })),
        );
      }
      return;
    }

    setLoadingInitial(true);
    positionsApi
      .getById(organizationId, id)
      .then((data) => {
        setLoadedPosition(data);
        setTitle(data.title);

        const isStandard = (SUGGESTED_DEPARTMENTS as readonly string[]).includes(data.department);
        if (isStandard) {
          setDeptSelection(data.department);
          setCustomDept('');
        } else {
          setDeptSelection('__custom__');
          setCustomDept(data.department);
        }

        setEmploymentType(data.employmentType);
        setWorkplaceType(data.workplaceType);
        setLocation(data.location);
        setMinExperience(data.minYearsExperience);
        setMaxExperience(data.maxYearsExperience);
        setVacancies(data.vacancies);
        setHiringManagerName(data.hiringManagerName ?? '');
        setDescription(data.description ?? '');
        setSummary(data.summary ?? '');
        setResponsibilitiesText((data.responsibilities || []).join('\n'));
        setQualificationsText((data.qualifications || []).join('\n'));
        setPreferredQualificationsText((data.preferredQualifications || []).join('\n'));
        setRequiredSkills([...data.requiredSkills]);
        setPreferredSkills([...data.preferredSkills]);
        setCriteria(
          (data.criteria || []).map((c) => ({
            id: c.id,
            name: c.name,
            description: c.description ?? '',
            weight: c.weight,
            category: c.category,
            evaluationGuide: c.evaluationGuide ?? '',
          })),
        );
        setMaxAccessibleStep(4);
        setLoadingInitial(false);
      })
      .catch((err) => {
        setLoadingInitial(false);
        setErrors({ form: isApiError(err) ? err.message : 'Failed to load position.' });
      });
  }, [id, isEditing, organizationId]);

  if (!canMutate) {
    return (
      <div className="page-container">
        <div className="placeholder-card" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
          <div className="placeholder-icon" style={{ background: '#fef2f2', color: '#ef4444', margin: '0 auto 1rem' }}>
            <ShieldAlert size={32} />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1e293b', marginBottom: '0.5rem' }}>
            Permission Denied
          </h2>
          <p style={{ color: '#64748b', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
            You do not have permission to create or edit job positions. Only workspace Owners, Admins, and Recruiters may modify positions.
          </p>
          <Button variant="secondary" onClick={() => navigate('/positions')}>
            Back to Positions
          </Button>
        </div>
      </div>
    );
  }

  if (loadingInitial) {
    return (
      <div className="page-container">
        <div className="placeholder-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <p style={{ color: '#64748b' }}>Loading position details...</p>
        </div>
      </div>
    );
  }

  const effectiveDepartment = deptSelection === '__custom__' ? customDept.trim() : deptSelection;

  // Weight Calculation
  const totalWeight = criteria.reduce((sum, c) => sum + (Number(c.weight) || 0), 0);
  const isWeight100 = totalWeight === 100;

  // Validation
  const validateStep = (stepNumber: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (stepNumber === 1) {
      if (!title.trim()) {
        newErrors.title = 'Position title is required.';
      } else if (title.trim().length > 200) {
        newErrors.title = 'Title cannot exceed 200 characters.';
      }

      if (!effectiveDepartment) {
        newErrors.department = 'Department is required.';
      } else if (effectiveDepartment.length > 100) {
        newErrors.department = 'Department cannot exceed 100 characters.';
      }

      if (!location.trim()) {
        newErrors.location = 'Location is required.';
      }

      if (minExperience < 0 || minExperience > 60) {
        newErrors.minExperience = 'Min experience must be between 0 and 60 years.';
      }
      if (maxExperience < 0 || maxExperience > 60) {
        newErrors.maxExperience = 'Max experience must be between 0 and 60 years.';
      }
      if (minExperience > maxExperience) {
        newErrors.maxExperience = 'Minimum experience cannot exceed maximum experience.';
      }

      if (vacancies < 1) {
        newErrors.vacancies = 'Vacancies must be at least 1.';
      }

      if (hiringManagerName.length > 150) {
        newErrors.hiringManagerName = 'Hiring manager name cannot exceed 150 characters.';
      }

      if (!description.trim()) {
        newErrors.description = 'Position description is required.';
      }
    }

    if (stepNumber === 2) {
      if (requiredSkills.length === 0) {
        newErrors.requiredSkills = 'Please provide at least 1 required skill.';
      }
    }

    if (stepNumber === 3) {
      if (criteria.length > 30) {
        newErrors.criteria = 'Cannot exceed 30 criteria.';
      }
      const names = new Set<string>();
      for (const c of criteria) {
        if (!c.name.trim()) {
          newErrors.criteria = 'All criteria must have a name.';
          break;
        }
        const lower = c.name.trim().toLowerCase();
        if (names.has(lower)) {
          newErrors.criteria = `Duplicate criterion name: "${c.name}".`;
          break;
        }
        names.add(lower);
        if (c.weight < 1 || c.weight > 100) {
          newErrors.criteria = 'Criterion weights must each be between 1 and 100.';
          break;
        }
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

  // Criteria Management
  const handleAddCriterion = (template?: Omit<WizardCriterion, 'id'>) => {
    if (criteria.length >= 30) {
      setErrors({ criteria: 'Maximum 30 criteria allowed.' });
      return;
    }
    const remaining = Math.max(0, 100 - totalWeight);
    const newCrit: WizardCriterion = {
      id: `crit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: template?.name || 'New Evaluation Dimension',
      description: template?.description || '',
      weight: template?.weight || (remaining > 0 ? Math.min(remaining, 20) : 10),
      category: template?.category || 'technical',
      evaluationGuide: template?.evaluationGuide || '',
    };
    setCriteria((prev) => [...prev, newCrit]);
  };

  const handleUpdateCriterion = (idx: number, patch: Partial<WizardCriterion>) => {
    setCriteria((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], ...patch };
      return copy;
    });
  };

  const handleDeleteCriterion = (idx: number) => {
    setCriteria((prev) => prev.filter((_, i) => i !== idx));
  };

  // Save / Publish
  const handleSave = async (targetStatus: 'draft' | 'open') => {
    if (!organizationId) return;

    if (targetStatus === 'open' && !isWeight100) {
      setCurrentStep(3);
      setErrors({
        criteria: `Cannot publish position: criteria weights must sum to exactly 100% (currently ${totalWeight}%).`,
      });
      return;
    }

    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      return;
    }

    setSaving(true);
    setConflictError(null);

    const responsibilities = responsibilitiesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const qualifications = qualificationsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const preferredQualifications = preferredQualificationsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const criteriaPayload: PositionCriteriaInput[] = criteria.map((c) => ({
      name: c.name.trim(),
      description: c.description.trim() || null,
      weight: Number(c.weight),
      category: c.category,
      evaluationGuide: c.evaluationGuide.trim() || null,
    }));

    try {
      if (isEditing && loadedPosition) {
        const normTitle = title.trim();
        const normLocation = location.trim();
        const normDescription = description.trim();
        const normSummary = summary.trim() || description.trim();
        const normHiringManager = hiringManagerName.trim() || null;
        const loadedSummary = loadedPosition.summary ?? loadedPosition.description;

        const arraysEqual = (a: readonly string[], b: readonly string[]): boolean => {
          if (a.length !== b.length) return false;
          return a.every((val, i) => val === b[i]);
        };

        const hasContentChanges =
          normTitle !== loadedPosition.title ||
          effectiveDepartment !== loadedPosition.department ||
          employmentType !== loadedPosition.employmentType ||
          workplaceType !== loadedPosition.workplaceType ||
          normLocation !== loadedPosition.location ||
          Number(minExperience) !== loadedPosition.minYearsExperience ||
          Number(maxExperience) !== loadedPosition.maxYearsExperience ||
          Number(vacancies) !== loadedPosition.vacancies ||
          normHiringManager !== (loadedPosition.hiringManagerName || null) ||
          normDescription !== (loadedPosition.description || '') ||
          normSummary !== (loadedSummary || '') ||
          !arraysEqual(responsibilities, loadedPosition.responsibilities) ||
          !arraysEqual(qualifications, loadedPosition.qualifications) ||
          !arraysEqual(preferredQualifications, loadedPosition.preferredQualifications) ||
          !arraysEqual(requiredSkills, loadedPosition.requiredSkills) ||
          !arraysEqual(preferredSkills, loadedPosition.preferredSkills) ||
          targetStatus !== loadedPosition.status;

        const criteriaEqual = (
          a: readonly PositionCriteriaInput[],
          b: readonly PositionCriteria[] | undefined,
        ): boolean => {
          const bList = b ?? [];
          if (a.length !== bList.length) return false;
          return a.every((item, i) => {
            const loaded = bList[i];
            if (!loaded) return false;
            return (
              item.name === loaded.name &&
              (item.description ?? null) === (loaded.description ?? null) &&
              item.weight === loaded.weight &&
              (item.category ?? 'technical') === loaded.category &&
              (item.evaluationGuide ?? null) === (loaded.evaluationGuide ?? null)
            );
          });
        };

        const hasCriteriaChanges = !criteriaEqual(criteriaPayload, loadedPosition.criteria);

        let currentVersion = loadedPosition.version;

        // Step 1: Update position details ONLY if content or status actually changed
        if (hasContentChanges) {
          const updated = await positionsApi.update(
            organizationId,
            loadedPosition.id,
            currentVersion,
            {
              title: normTitle,
              department: effectiveDepartment,
              employmentType,
              workplaceType,
              location: normLocation,
              minYearsExperience: Number(minExperience),
              maxYearsExperience: Number(maxExperience),
              vacancies: Number(vacancies),
              hiringManagerName: normHiringManager,
              description: normDescription,
              summary: normSummary,
              responsibilities,
              qualifications,
              preferredQualifications,
              requiredSkills,
              preferredSkills,
              status: targetStatus,
            },
          );
          currentVersion = updated.version;
        }

        // Step 2: Replace criteria ONLY if criteria actually changed
        if (hasCriteriaChanges) {
          await positionsApi.replaceCriteria(
            organizationId,
            loadedPosition.id,
            currentVersion,
            criteriaPayload,
          );
        }

        navigate(`/positions/${loadedPosition.id}`);
      } else {
        // Step 1: Create Draft Position
        const created = await positionsApi.create(organizationId, {
          title: title.trim(),
          department: effectiveDepartment,
          employmentType,
          workplaceType,
          location: location.trim(),
          minYearsExperience: Number(minExperience),
          maxYearsExperience: Number(maxExperience),
          vacancies: Number(vacancies),
          hiringManagerName: hiringManagerName.trim() || null,
          description: description.trim(),
          summary: summary.trim() || description.trim(),
          responsibilities,
          qualifications,
          preferredQualifications,
          requiredSkills,
          preferredSkills,
        });

        let nextVersion = created.version;

        // Step 2: Add criteria
        if (criteriaPayload.length > 0) {
          const withCrit = await positionsApi.replaceCriteria(
            organizationId,
            created.id,
            nextVersion,
            criteriaPayload,
          );
          nextVersion = withCrit.version;
        }

        // Step 3: If target is open, update status
        if (targetStatus === 'open') {
          await positionsApi.update(organizationId, created.id, nextVersion, { status: 'open' });
        }

        navigate(`/positions/${created.id}`);
      }
    } catch (err) {
      setSaving(false);
      if (isApiError(err) && err.status === 409) {
        setConflictError(
          'This position was modified by another user. Please reload the page to get the latest changes before saving.',
        );
      } else {
        setErrors({
          form: isApiError(err) ? err.message : 'An error occurred while saving the position.',
        });
      }
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '960px', margin: '0 auto' }}>
      {/* Header */}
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
              {isEditing ? `Edit Position: ${title || 'Role'}` : 'Create Job Position'}
            </h1>
            <p className="page-subtitle">
              Configure role specifications, experience parameters, and structured evaluation rubrics.
            </p>
          </div>
        </div>
      </div>

      {/* Conflict Error Banner */}
      {conflictError && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            borderRadius: '8px',
            padding: '1rem 1.25rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <AlertTriangle size={20} />
            <span style={{ fontSize: '14px', fontWeight: 500 }}>{conflictError}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
            Reload Page
          </Button>
        </div>
      )}

      {/* General Form Error Banner */}
      {errors.form && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            borderRadius: '8px',
            padding: '0.875rem 1.25rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
          }}
        >
          <AlertTriangle size={18} />
          <span style={{ fontSize: '14px' }}>{errors.form}</span>
        </div>
      )}

      {/* Step Indicator */}
      <div style={{ marginBottom: '1.5rem' }}>
        <StepIndicator
          steps={WIZARD_STEPS}
          currentStep={currentStep}
          maxAccessibleStep={maxAccessibleStep}
          onStepClick={(stepId) => {
            if (stepId <= maxAccessibleStep) {
              setCurrentStep(stepId);
            }
          }}
        />
      </div>

      {/* Form Steps */}
      <div className="card" style={{ padding: '1.75rem', marginBottom: '1.5rem' }}>
        {/* STEP 1: Basic Information */}
        {currentStep === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem' }}>
              Basic Information
            </h2>

            <FormField label="Job Position Title" required error={errors.title}>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Senior Backend Engineer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </FormField>

            {/* Department (Suggestions + Custom) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <FormField label="Department" required error={errors.department}>
                <select
                  aria-label="Department"
                  className="form-select"
                  value={deptSelection}
                  onChange={(e) => setDeptSelection(e.target.value)}
                >
                  {SUGGESTED_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                  <option value="__custom__">Custom Department...</option>
                </select>
              </FormField>

              {deptSelection === '__custom__' && (
                <FormField label="Custom Department Name" required error={errors.department}>
                  <input
                    type="text"
                    aria-label="Custom Department Name"
                    className="form-input"
                    placeholder="Enter custom department name"
                    value={customDept}
                    onChange={(e) => setCustomDept(e.target.value)}
                  />
                </FormField>
              )}
            </div>

            {/* Employment Type & Workplace Type */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <FormField label="Employment Type" required>
                <select
                  aria-label="Employment Type"
                  className="form-select"
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
                >
                  {EMPLOYMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Workplace Type" required>
                <select
                  aria-label="Workplace Type"
                  className="form-select"
                  value={workplaceType}
                  onChange={(e) => setWorkplaceType(e.target.value as WorkplaceType)}
                >
                  {WORKPLACE_TYPES.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Location" required error={errors.location}>
                <input
                  type="text"
                  aria-label="Location"
                  className="form-input"
                  placeholder="e.g. San Francisco, CA or Remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </FormField>
            </div>

            {/* Experience Range (0-60) & Vacancies */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <FormField label="Min Experience (Years)" required error={errors.minExperience}>
                <input
                  type="number"
                  aria-label="Min Experience (Years)"
                  className="form-input"
                  min={0}
                  max={60}
                  value={minExperience}
                  onChange={(e) => setMinExperience(parseInt(e.target.value, 10) || 0)}
                />
              </FormField>

              <FormField label="Max Experience (Years)" required error={errors.maxExperience}>
                <input
                  type="number"
                  aria-label="Max Experience (Years)"
                  className="form-input"
                  min={0}
                  max={60}
                  value={maxExperience}
                  onChange={(e) => setMaxExperience(parseInt(e.target.value, 10) || 0)}
                />
              </FormField>

              <FormField label="Vacancies" required error={errors.vacancies}>
                <input
                  type="number"
                  aria-label="Vacancies"
                  className="form-input"
                  min={1}
                  value={vacancies}
                  onChange={(e) => setVacancies(parseInt(e.target.value, 10) || 1)}
                />
              </FormField>
            </div>

            {/* Hiring Manager Name (Optional, No Email) */}
            <FormField label="Hiring Manager Name (Optional)" error={errors.hiringManagerName}>
              <input
                type="text"
                aria-label="Hiring Manager Name (Optional)"
                className="form-input"
                placeholder="e.g. Alex Rivera"
                value={hiringManagerName}
                onChange={(e) => setHiringManagerName(e.target.value)}
              />
            </FormField>

            {/* Description & Summary */}
            <FormField label="Role Description" required error={errors.description}>
              <textarea
                aria-label="Role Description"
                className="form-input"
                rows={4}
                placeholder="Detailed description of the role, team context, and key objectives..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </FormField>

            <FormField label="Short Summary (Optional)">
              <textarea
                className="form-input"
                rows={2}
                placeholder="A concise 1-2 sentence preview for position cards..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </FormField>
          </div>
        )}

        {/* STEP 2: Role Requirements */}
        {currentStep === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem' }}>
              Role Requirements & Skills
            </h2>

            <FormField label="Required Skills (Tags)" required error={errors.requiredSkills}>
              <SkillTagInput
                skills={requiredSkills}
                onChange={setRequiredSkills}
                placeholder="Type skill and press Enter (e.g. Go, Distributed Systems)"
              />
            </FormField>

            <FormField label="Preferred Skills (Tags)">
              <SkillTagInput
                skills={preferredSkills}
                onChange={setPreferredSkills}
                placeholder="Type skill and press Enter (e.g. Kubernetes, GraphQL)"
              />
            </FormField>

            <FormField label="Key Responsibilities (One per line)">
              <textarea
                className="form-input"
                rows={4}
                placeholder="Design and scale distributed APIs...&#10;Collaborate with product and data engineering...&#10;Mentor engineers..."
                value={responsibilitiesText}
                onChange={(e) => setResponsibilitiesText(e.target.value)}
              />
            </FormField>

            <FormField label="Required Qualifications (One per line)">
              <textarea
                className="form-input"
                rows={4}
                placeholder="BS/MS in Computer Science or equivalent experience...&#10;Proven experience with relational databases..."
                value={qualificationsText}
                onChange={(e) => setQualificationsText(e.target.value)}
              />
            </FormField>

            <FormField label="Preferred Qualifications (One per line)">
              <textarea
                className="form-input"
                rows={3}
                placeholder="Experience with event-driven architectures...&#10;Contributions to open-source software..."
                value={preferredQualificationsText}
                onChange={(e) => setPreferredQualificationsText(e.target.value)}
              />
            </FormField>
          </div>
        )}

        {/* STEP 3: Evaluation Framework (Criteria) */}
        {currentStep === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0f172a' }}>
                  Evaluation Rubric & Criteria
                </h2>
                <p style={{ fontSize: '13px', color: '#64748b' }}>
                  Define weighted dimensions for candidate evaluation. (Drafts may have incomplete weights; published roles require exactly 100%).
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={() => handleAddCriterion()}
                  disabled={criteria.length >= 30}
                >
                  Add Custom Criterion
                </Button>
              </div>
            </div>

            {/* Weight Allocation Meter */}
            <WeightageMeter
              criteria={criteria.map((c) => ({
                id: c.id,
                name: c.name,
                description: c.description,
                weight: c.weight,
                mandatory: false,
                evidenceGuidance: c.evaluationGuide,
                order: 1,
              }))}
            />

            {errors.criteria && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#991b1b',
                  borderRadius: '6px',
                  padding: '0.625rem 0.875rem',
                  fontSize: '13px',
                }}
              >
                {errors.criteria}
              </div>
            )}

            {/* Suggested Template Chips */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', padding: '0.75rem', background: '#f8fafc', borderRadius: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>Suggested Rubrics:</span>
              {DEFAULT_SUGGESTED_TEMPLATES.map((tmpl) => (
                <button
                  key={tmpl.name}
                  type="button"
                  className="skill-chip"
                  style={{ cursor: 'pointer', background: '#ffffff', border: '1px solid #cbd5e1' }}
                  onClick={() => handleAddCriterion(tmpl)}
                  disabled={criteria.length >= 30}
                >
                  + {tmpl.name} ({tmpl.weight}%)
                </button>
              ))}
            </div>

            {/* Criteria List */}
            {criteria.length === 0 ? (
              <div className="placeholder-card" style={{ padding: '2rem', textAlign: 'center' }}>
                <p style={{ color: '#64748b' }}>No criteria added yet. Add a custom dimension or select a suggestion above.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {criteria.map((crit, idx) => (
                  <div
                    key={crit.id}
                    className="card"
                    style={{
                      padding: '1rem 1.25rem',
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, marginRight: '1rem' }}>
                        <span className="criteria-order-badge">#{idx + 1}</span>
                        <input
                          type="text"
                          className="form-input"
                          style={{ fontWeight: 600, fontSize: '14px' }}
                          value={crit.name}
                          onChange={(e) => handleUpdateCriterion(idx, { name: e.target.value })}
                          placeholder="Criterion Name (e.g. Technical Depth)"
                        />
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <select
                          className="form-select"
                          style={{ width: '130px', height: '34px', fontSize: '12px' }}
                          value={crit.category}
                          onChange={(e) =>
                            handleUpdateCriterion(idx, {
                              category: e.target.value as CriteriaCategory,
                            })
                          }
                        >
                          {CRITERIA_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            className="form-input"
                            style={{ width: '65px', height: '34px', textAlign: 'center' }}
                            value={crit.weight}
                            onChange={(e) =>
                              handleUpdateCriterion(idx, {
                                weight: Math.max(1, Math.min(100, parseInt(e.target.value, 10) || 1)),
                              })
                            }
                          />
                          <span style={{ fontSize: '13px', fontWeight: 600, color: '#64748b' }}>%</span>
                        </div>

                        <button
                          type="button"
                          className="criteria-btn-action delete"
                          onClick={() => handleDeleteCriterion(idx)}
                          title="Remove criterion"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: '3px' }}>
                          Description & Standards
                        </label>
                        <textarea
                          className="form-input"
                          rows={2}
                          style={{ fontSize: '12px' }}
                          placeholder="Describe specific observable skills or performance expected..."
                          value={crit.description}
                          onChange={(e) => handleUpdateCriterion(idx, { description: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: '3px' }}>
                          Interviewer Evaluation Guide
                        </label>
                        <textarea
                          className="form-input"
                          rows={2}
                          style={{ fontSize: '12px' }}
                          placeholder="Questions, evidence guidance, or rubric signals to assess..."
                          value={crit.evaluationGuide}
                          onChange={(e) => handleUpdateCriterion(idx, { evaluationGuide: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Review & Publish */}
        {currentStep === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0f172a' }}>
              Review & Finalize
            </h2>
            <p style={{ fontSize: '13px', color: '#64748b', marginTop: '-0.75rem' }}>
              Confirm your job position details before saving as draft or publishing as active open role.
            </p>

            <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>{title}</h3>
                <Badge variant={isWeight100 ? 'success' : 'neutral'}>
                  {isWeight100 ? 'Ready to Publish' : 'Draft Ready'}
                </Badge>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', fontSize: '13px', color: '#475569' }}>
                <div><strong>Department:</strong> {effectiveDepartment}</div>
                <div><strong>Type:</strong> {employmentType} ({workplaceType})</div>
                <div><strong>Location:</strong> {location}</div>
                <div><strong>Experience:</strong> {minExperience}–{maxExperience} years</div>
                <div><strong>Vacancies:</strong> {vacancies}</div>
                {hiringManagerName && <div><strong>Hiring Manager:</strong> {hiringManagerName}</div>}
              </div>
            </div>

            {/* Criteria Summary */}
            <div>
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#1e293b', marginBottom: '0.5rem' }}>
                Evaluation Dimensions ({criteria.length} Criteria • Total: {totalWeight}%)
              </h4>
              <WeightageMeter
                criteria={criteria.map((c) => ({
                  id: c.id,
                  name: c.name,
                  description: c.description,
                  weight: c.weight,
                  mandatory: false,
                  evidenceGuidance: c.evaluationGuide,
                  order: 1,
                }))}
              />
            </div>
          </div>
        )}

        {/* Footer Navigation Buttons */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #f1f5f9',
            paddingTop: '1.25rem',
            marginTop: '1.5rem',
          }}
        >
          <div>
            {currentStep > 1 && (
              <Button
                variant="secondary"
                icon={<ArrowLeft size={16} />}
                onClick={handlePrevStep}
                disabled={saving}
              >
                Previous Step
              </Button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Button
              variant="secondary"
              icon={<Save size={15} />}
              onClick={() => handleSave('draft')}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save as Draft'}
            </Button>

            {currentStep < 4 ? (
              <Button
                variant="primary"
                icon={<ArrowRight size={16} />}
                onClick={handleNextStep}
                disabled={saving}
              >
                Next Step
              </Button>
            ) : (
              <Button
                variant="primary"
                icon={<CheckCircle2 size={16} />}
                onClick={() => handleSave('open')}
                disabled={saving || !isWeight100}
                title={!isWeight100 ? 'Criteria must total 100% to publish' : undefined}
              >
                {saving ? 'Publishing...' : 'Publish Position'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
