import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  Copy,
  PauseCircle,
  PlayCircle,
  XCircle,
  Briefcase,
  MapPin,
  Clock,
  Calendar,
  Users,
  CheckCircle2,
  FileCheck2,
  Sparkles,
  ShieldCheck,
  Share2,
  Sliders,
  Layers,
  UserPlus
} from 'lucide-react';
import { Position, PositionStatus, Candidate } from '../../types';
import { positionsService } from '../../services/positionsService';
import { candidatesService } from '../../services/candidatesService';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { WeightageMeter } from '../../components/common/WeightageMeter';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { CandidateTable } from '../../components/candidates/CandidateTable';

export const PositionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [position, setPosition] = useState<Position | null>(null);
  const [positionCandidates, setPositionCandidates] = useState<Candidate[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'requirements' | 'framework' | 'candidates'>('overview');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [actionModal, setActionModal] = useState<{
    isOpen: boolean;
    type: 'close' | 'pause' | null;
  }>({
    isOpen: false,
    type: null
  });

  const loadPosition = () => {
    if (!id) return;
    const found = positionsService.getPositionById(id);
    if (found) {
      setPosition(found);
      const cands = candidatesService.getCandidatesByPositionId(id);
      setPositionCandidates(cands);
    } else {
      navigate('/positions');
    }
  };

  useEffect(() => {
    loadPosition();
  }, [id]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  if (!position) {
    return (
      <div className="page-container">
        <div className="placeholder-card">
          <p>Loading position details...</p>
        </div>
      </div>
    );
  }

  const handleDuplicate = () => {
    const dup = positionsService.duplicatePosition(position.id);
    if (dup) {
      showToast('Position duplicated as draft.');
      navigate(`/positions/${dup.id}`);
    }
  };

  const handleTogglePause = () => {
    const nextStatus: PositionStatus = position.status === 'Paused' ? 'Open' : 'Paused';
    const updated = positionsService.updatePositionStatus(position.id, nextStatus);
    if (updated) {
      setPosition(updated);
      showToast(
        nextStatus === 'Paused'
          ? 'Position paused. Inflow suspended.'
          : 'Position reopened and active.'
      );
    }
  };

  const handleClosePosition = () => {
    const updated = positionsService.updatePositionStatus(position.id, 'Closed');
    if (updated) {
      setPosition(updated);
      showToast('Position marked as Closed.');
    }
    setActionModal({ isOpen: false, type: null });
  };

  const getStatusBadge = (status: PositionStatus) => {
    switch (status) {
      case 'Open':
      case 'Active':
        return <Badge variant="success" dot>Open</Badge>;
      case 'Draft':
        return <Badge variant="neutral" dot>Draft</Badge>;
      case 'Paused':
      case 'On Hold':
        return <Badge variant="warning" dot>Paused</Badge>;
      case 'Closed':
        return <Badge variant="danger" dot>Closed</Badge>;
      default:
        return <Badge variant="info" dot>{status}</Badge>;
    }
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'N/A';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="page-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="page-toast-notification">
          <CheckCircle2 size={16} color="#10b981" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner & Header */}
      <div className="page-header-banner">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
          <button
            type="button"
            className="criteria-btn-action"
            onClick={() => navigate('/positions')}
            title="Back to Positions"
            style={{ marginTop: '4px' }}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
              {getStatusBadge(position.status)}
              <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>
                {position.department} • {position.employmentType || position.type}
              </span>
            </div>
            <h1 className="page-title" style={{ marginTop: '0.25rem' }}>
              {position.title}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.375rem', fontSize: '13px', color: '#64748b', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={14} color="#94a3b8" />
                <span>{position.location} ({position.workplaceType || 'Hybrid'})</span>
              </div>
              <span>•</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Briefcase size={14} color="#94a3b8" />
                <span>{position.minExperience}-{position.maxExperience} yrs experience</span>
              </div>
              <span>•</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={14} color="#94a3b8" />
                <span>Updated {position.lastUpdated || formatDate(position.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button
            variant="secondary"
            size="sm"
            icon={<Edit3 size={14} />}
            onClick={() => navigate(`/positions/${position.id}/edit`)}
          >
            Edit Position
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={<Copy size={14} />}
            onClick={handleDuplicate}
            title="Duplicate position"
          >
            Duplicate
          </Button>

          {position.status !== 'Closed' && (
            <Button
              variant="secondary"
              size="sm"
              icon={
                position.status === 'Paused' ? (
                  <PlayCircle size={14} color="#10b981" />
                ) : (
                  <PauseCircle size={14} color="#f59e0b" />
                )
              }
              onClick={handleTogglePause}
            >
              {position.status === 'Paused' ? 'Reopen' : 'Pause'}
            </Button>
          )}

          {position.status !== 'Closed' && (
            <Button
              variant="subtle"
              size="sm"
              icon={<XCircle size={14} color="#ef4444" />}
              onClick={() => setActionModal({ isOpen: true, type: 'close' })}
              title="Close position"
            >
              Close
            </Button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ borderBottom: '1px solid #e2e8f0', display: 'flex', gap: '1.5rem' }}>
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'requirements', label: 'Role Requirements' },
          { key: 'framework', label: 'Evaluation Framework' },
          { key: 'candidates', label: `Candidates (${position.candidatesCount})` }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as any)}
            className={`btn btn-subtle ${activeTab === tab.key ? 'active' : ''}`}
            style={{
              padding: '0.75rem 0.25rem',
              borderRadius: 0,
              fontWeight: activeTab === tab.key ? 600 : 500,
              color: activeTab === tab.key ? '#6366f1' : '#64748b',
              borderBottom: activeTab === tab.key ? '2px solid #6366f1' : '2px solid transparent',
              marginBottom: '-1px'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* =========================================================================
          TAB 1: OVERVIEW
          ========================================================================= */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
          {/* Left Column: Description, Responsibilities & Skills */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Mission & Description */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Mission & Position Scope</h3>
              </div>
              <div className="card-body">
                <p style={{ color: '#334155', lineHeight: 1.6, fontSize: '14px' }}>
                  {position.description}
                </p>

                {position.summary && (
                  <div style={{ marginTop: '1rem', padding: '0.875rem 1rem', background: '#fafbfc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px', color: '#475569' }}>
                    <strong style={{ color: '#0f172a' }}>Executive Summary:</strong> {position.summary}
                  </div>
                )}
              </div>
            </div>

            {/* Core Responsibilities */}
            {position.responsibilities && position.responsibilities.length > 0 && (
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Key Responsibilities</h3>
                </div>
                <div className="card-body">
                  <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', paddingLeft: '1.25rem', fontSize: '13.5px', color: '#334155' }}>
                    {position.responsibilities.map((resp, i) => (
                      <li key={i} style={{ lineHeight: 1.5 }}>
                        {resp}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Required & Preferred Skills */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Competency Skills</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>REQUIRED SKILLS</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem', marginTop: '0.375rem' }}>
                    {position.requiredSkills?.map((skill, i) => (
                      <span key={i} className="skill-chip">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {position.preferredSkills && position.preferredSkills.length > 0 && (
                  <div>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>PREFERRED / BONUS SKILLS</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem', marginTop: '0.375rem' }}>
                      {position.preferredSkills.map((skill, i) => (
                        <span key={i} className="skill-chip" style={{ background: '#f1f5f9', borderColor: '#e2e8f0', color: '#475569' }}>
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Requisition Meta & Pipeline Stats */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Requisition Meta Details */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ fontSize: '1rem' }}>Requisition Metadata</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Department</span>
                  <strong style={{ color: '#0f172a' }}>{position.department}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Employment Type</span>
                  <strong style={{ color: '#0f172a' }}>{position.employmentType || position.type}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Workplace</span>
                  <strong style={{ color: '#0f172a' }}>{position.workplaceType || 'Hybrid'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Experience Level</span>
                  <strong style={{ color: '#0f172a' }}>{position.minExperience}-{position.maxExperience} Years</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Open Vacancies</span>
                  <strong style={{ color: '#0f172a' }}>{position.vacancies || 1}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.25rem' }}>
                  <span style={{ color: '#64748b' }}>Hiring Manager</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Avatar src={position.hiringManager?.avatar} name={position.hiringManager?.name || 'HM'} size="sm" />
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>{position.hiringManager?.name || 'Lead Manager'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Hiring Progress KPI summary */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ fontSize: '1rem' }}>Hiring Loop Activity</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.625rem 0.875rem', background: '#fafbfc', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Users size={16} color="#6366f1" />
                    <span style={{ fontSize: '13px', color: '#475569' }}>Total Inflow</span>
                  </div>
                  <strong style={{ fontSize: '15px', color: '#0f172a' }}>{position.candidatesCount}</strong>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.625rem 0.875rem', background: '#f0f9ff', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Calendar size={16} color="#0284c7" />
                    <span style={{ fontSize: '13px', color: '#0369a1' }}>Active In Interview</span>
                  </div>
                  <strong style={{ fontSize: '15px', color: '#0369a1' }}>{position.interviewingCount}</strong>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.625rem 0.875rem', background: '#ecfdf5', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CheckCircle2 size={16} color="#10b981" />
                    <span style={{ fontSize: '13px', color: '#065f46' }}>Criteria Calibrated</span>
                  </div>
                  <strong style={{ fontSize: '15px', color: '#065f46' }}>100%</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: ROLE REQUIREMENTS
          ========================================================================= */}
      {activeTab === 'requirements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Summary */}
          {position.summary && (
            <div className="card" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>Role Summary</h3>
              <p style={{ color: '#475569', marginTop: '0.5rem', lineHeight: 1.6, fontSize: '14px' }}>
                {position.summary}
              </p>
            </div>
          )}

          {/* Key Responsibilities */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Key Responsibilities</h3>
            </div>
            <div className="card-body">
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', paddingLeft: '1.25rem', fontSize: '14px', color: '#334155' }}>
                {position.responsibilities?.map((item, i) => (
                  <li key={i} style={{ lineHeight: 1.5 }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Required Qualifications */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Required Qualifications</h3>
            </div>
            <div className="card-body">
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', paddingLeft: '1.25rem', fontSize: '14px', color: '#334155' }}>
                {position.qualifications?.map((item, i) => (
                  <li key={i} style={{ lineHeight: 1.5 }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Preferred Qualifications */}
          {position.preferredQualifications && position.preferredQualifications.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Preferred / Bonus Qualifications</h3>
              </div>
              <div className="card-body">
                <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', paddingLeft: '1.25rem', fontSize: '14px', color: '#475569' }}>
                  {position.preferredQualifications.map((item, i) => (
                    <li key={i} style={{ lineHeight: 1.5 }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 3: EVALUATION FRAMEWORK
          ========================================================================= */}
      {activeTab === 'framework' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Weightage Distribution Visualization */}
          <WeightageMeter criteria={position.evaluationCriteria || []} />

          {/* All Configured Criteria List */}
          <div className="card">
            <div className="card-header">
              <div className="card-title-group">
                <h3 className="card-title">Configured Evaluation Dimensions</h3>
                <p className="card-subtitle">Criteria, weights, and evidence markers used for candidate scoring</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<Edit3 size={13} />}
                onClick={() => navigate(`/positions/${position.id}/edit`)}
              >
                Modify Framework
              </Button>
            </div>

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Dimension</th>
                    <th>Weight</th>
                    <th>Gate Type</th>
                    <th>Evidence Guidance for Interviewers</th>
                  </tr>
                </thead>
                <tbody>
                  {position.evaluationCriteria?.map((c, i) => (
                    <tr key={c.id || i}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span style={{ fontWeight: 600, color: '#0f172a' }}>{c.name}</span>
                          <span style={{ fontSize: '12px', color: '#64748b' }}>{c.description}</span>
                        </div>
                      </td>
                      <td>
                        <strong style={{ fontSize: '15px', color: '#6366f1' }}>{c.weight}%</strong>
                      </td>
                      <td>
                        {c.mandatory ? (
                          <Badge variant="danger" dot>Mandatory Gate</Badge>
                        ) : (
                          <Badge variant="neutral">Weighted Score</Badge>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '12.5px', color: '#334155' }}>
                          <FileCheck2 size={14} color="#6366f1" style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>{c.evidenceGuidance || 'Review candidate answers and work artifacts.'}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: CANDIDATES ASSOCIATED WITH THIS ROLE
          ========================================================================= */}
      {activeTab === 'candidates' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card-header" style={{ padding: '1rem 1.25rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div className="card-title-group">
              <h3 className="card-title">Role Candidates ({positionCandidates.length})</h3>
              <p className="card-subtitle">
                Active applicants and evaluated CV dossiers associated with "{position.title}"
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {positionCandidates.length >= 2 && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Users size={13} />}
                  onClick={() => navigate(`/candidates/compare?positionId=${position.id}`)}
                >
                  Compare Candidates
                </Button>
              )}

              <Button
                variant="secondary"
                size="sm"
                icon={<Share2 size={13} />}
                onClick={() => navigate(`/candidates/new?tab=upload&positionId=${position.id}`)}
              >
                Upload CVs to Role
              </Button>

              <Button
                variant="primary"
                size="sm"
                icon={<UserPlus size={14} />}
                onClick={() => navigate(`/candidates/new?positionId=${position.id}`)}
              >
                Add Candidate
              </Button>
            </div>
          </div>

          {positionCandidates.length === 0 ? (
            <div className="placeholder-card">
              <div className="placeholder-icon">
                <Users size={26} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#0f172a' }}>
                No candidates in this pipeline yet
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#64748b', maxWidth: '420px' }}>
                Upload applicant CVs or create manual candidate profiles to start evaluating against this position rubric.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <Button
                  variant="primary"
                  size="sm"
                  icon={<UserPlus size={14} />}
                  onClick={() => navigate(`/candidates/new?tab=upload&positionId=${position.id}`)}
                >
                  Upload First CV
                </Button>
              </div>
            </div>
          ) : (
            <CandidateTable candidates={positionCandidates} />
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={actionModal.isOpen && actionModal.type === 'close'}
        title="Close Position?"
        description={`Are you sure you want to close "${position.title}"? Closed positions will no longer accept new candidate applications.`}
        confirmLabel="Close Position"
        variant="danger"
        onConfirm={handleClosePosition}
        onCancel={() => setActionModal({ isOpen: false, type: null })}
      />
    </div>
  );
};

export default PositionDetailPage;
