import React, { useState } from 'react';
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
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Archive,
  Users,
  ShieldAlert,
  Percent,
  FileCheck2,
} from 'lucide-react';
import { usePositionDetail } from './usePositionDetail';
import { type PositionStatus } from '../../services/api/positionsApi';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { WeightageMeter } from '../../components/common/WeightageMeter';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';

export const PositionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    position,
    loading,
    error,
    role,
    hasAccess,
    isReadOnly,
    canMutate,
    reload,
    updateStatus,
    duplicate,
  } = usePositionDetail(id);

  const [activeTab, setActiveTab] = useState<'overview' | 'requirements' | 'framework'>('overview');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [actionModal, setActionModal] = useState<{
    isOpen: boolean;
    type: 'close' | 'archive' | 'restore' | null;
  }>({
    isOpen: false,
    type: null,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  if (!hasAccess && role === 'interviewer') {
    return (
      <div className="page-container">
        <div className="placeholder-card" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
          <div className="placeholder-icon" style={{ background: '#fef2f2', color: '#ef4444', margin: '0 auto 1rem' }}>
            <ShieldAlert size={32} />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1e293b', marginBottom: '0.5rem' }}>
            Access Restricted
          </h2>
          <p style={{ color: '#64748b', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
            The Interviewer role does not have access to view position details.
          </p>
          <Button variant="secondary" onClick={() => navigate('/positions')}>
            Back to Positions
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="placeholder-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <p style={{ color: '#64748b' }}>Loading position details...</p>
        </div>
      </div>
    );
  }

  if (error || !position) {
    return (
      <div className="page-container">
        <div className="placeholder-card" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
          <div className="placeholder-icon" style={{ margin: '0 auto 1rem' }}>
            <AlertTriangle size={28} color="#ef4444" />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1e293b', marginBottom: '0.5rem' }}>
            Position Not Found
          </h2>
          <p style={{ color: '#64748b', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
            {error ?? 'This position could not be found or you do not have permission to view it.'}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <Button variant="secondary" onClick={() => navigate('/positions')}>
              Back to Positions
            </Button>
            {error && (
              <Button variant="primary" onClick={reload} icon={<RotateCcw size={14} />}>
                Retry
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const getStatusBadge = (status: PositionStatus) => {
    switch (status) {
      case 'open':
        return <Badge variant="success" dot>Open</Badge>;
      case 'draft':
        return <Badge variant="neutral" dot>Draft</Badge>;
      case 'paused':
        return <Badge variant="warning" dot>Paused</Badge>;
      case 'closed':
        return <Badge variant="danger" dot>Closed</Badge>;
      case 'archived':
        return <Badge variant="neutral" dot>Archived</Badge>;
      default:
        return <Badge variant="info" dot>{status}</Badge>;
    }
  };

  const handleDuplicate = async () => {
    const result = await duplicate();
    if (result.ok && result.newId) {
      showToast('Position duplicated as new Draft.');
      navigate(`/positions/${result.newId}`);
    } else {
      showToast(result.error ?? 'Failed to duplicate position.');
    }
  };

  const handleTogglePause = async () => {
    const nextStatus: PositionStatus = position.status === 'paused' ? 'open' : 'paused';
    const result = await updateStatus(nextStatus);
    if (result.ok) {
      showToast(
        nextStatus === 'paused'
          ? 'Position paused. Candidate inflow suspended.'
          : 'Position reopened and active.',
      );
    } else {
      showToast(result.error ?? 'Failed to update position.');
    }
  };

  const handleConfirmAction = async () => {
    if (actionModal.type === 'close') {
      const result = await updateStatus('closed');
      if (result.ok) showToast('Position closed.');
      else showToast(result.error ?? 'Failed to close position.');
    } else if (actionModal.type === 'archive') {
      const result = await updateStatus('archived');
      if (result.ok) showToast('Position archived.');
      else showToast(result.error ?? 'Failed to archive position.');
    } else if (actionModal.type === 'restore') {
      const result = await updateStatus('draft');
      if (result.ok) showToast('Position restored as Draft.');
      else showToast(result.error ?? 'Failed to restore position.');
    }
    setActionModal({ isOpen: false, type: null });
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return 'Recent';
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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

      {/* Top Navigation Back */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <button
          type="button"
          className="criteria-btn-action"
          onClick={() => navigate('/positions')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.75rem', width: 'auto' }}
        >
          <ArrowLeft size={16} />
          <span style={{ fontSize: '13px', fontWeight: 500 }}>All Positions</span>
        </button>

        <span style={{ fontSize: '12px', color: '#94a3b8' }}>
          Version {position.version} • Updated {formatDate(position.updatedAt)}
        </span>
      </div>

      {/* Position Header Banner Card */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.375rem' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  color: '#6366f1',
                  letterSpacing: '0.05em',
                }}
              >
                {position.department}
              </span>
              {getStatusBadge(position.status)}
            </div>

            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
              {position.title}
            </h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.25rem', fontSize: '13px', color: '#64748b' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <MapPin size={15} color="#94a3b8" />
                <span>{position.location} ({position.workplaceType})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Clock size={15} color="#94a3b8" />
                <span>{position.minYearsExperience}–{position.maxYearsExperience} yrs exp</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Briefcase size={15} color="#94a3b8" />
                <span>{position.employmentType} • {position.vacancies} {position.vacancies === 1 ? 'opening' : 'openings'}</span>
              </div>
              {position.hiringManagerName && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <span style={{ color: '#94a3b8' }}>HM:</span>
                  <span style={{ fontWeight: 500, color: '#334155' }}>{position.hiringManagerName}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          {canMutate && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Button
                variant="secondary"
                size="sm"
                icon={<Edit3 size={14} />}
                onClick={() => navigate(`/positions/${position.id}/edit`)}
              >
                Edit
              </Button>

              <Button
                variant="secondary"
                size="sm"
                icon={<Copy size={14} />}
                onClick={handleDuplicate}
              >
                Duplicate
              </Button>

              {(position.status === 'open' || position.status === 'paused') && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={position.status === 'paused' ? <PlayCircle size={14} /> : <PauseCircle size={14} />}
                  onClick={handleTogglePause}
                >
                  {position.status === 'paused' ? 'Reopen' : 'Pause'}
                </Button>
              )}

              {(position.status === 'open' || position.status === 'paused') && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<XCircle size={14} />}
                  onClick={() => setActionModal({ isOpen: true, type: 'close' })}
                >
                  Close
                </Button>
              )}

              {(position.status === 'draft' || position.status === 'closed') && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Archive size={14} />}
                  onClick={() => setActionModal({ isOpen: true, type: 'archive' })}
                >
                  Archive
                </Button>
              )}

              {position.status === 'archived' && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<RotateCcw size={14} />}
                  onClick={() => setActionModal({ isOpen: true, type: 'restore' })}
                >
                  Restore to Draft
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tabs Bar */}
      <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
        {[
          { key: 'overview', label: 'Role Overview' },
          { key: 'requirements', label: 'Requirements & Skills' },
          { key: 'framework', label: `Evaluation Rubric (${position.criteria?.length ?? 0})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            style={{
              padding: '0.75rem 1.25rem',
              fontSize: '14px',
              fontWeight: 600,
              color: activeTab === tab.key ? '#6366f1' : '#64748b',
              borderBottom: activeTab === tab.key ? '2px solid #6366f1' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: Overview */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.25rem' }}>
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.75rem' }}>
              Role Mission & Description
            </h3>
            <p style={{ fontSize: '14px', color: '#334155', lineHeight: '1.7', whiteSpace: 'pre-wrap', marginBottom: '1.5rem' }}>
              {position.description || 'No detailed description provided.'}
            </p>

            {position.summary && (
              <>
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem' }}>
                  Summary Preview
                </h4>
                <p style={{ fontSize: '13px', color: '#64748b', lineHeight: '1.6' }}>
                  {position.summary}
                </p>
              </>
            )}
          </div>

          <div className="card" style={{ padding: '1.25rem', height: 'fit-content' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', marginBottom: '1rem' }}>
              Role Specifications
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', fontSize: '13px' }}>
              <div>
                <span style={{ color: '#94a3b8', display: 'block', fontSize: '11px', fontWeight: 600 }}>DEPARTMENT</span>
                <span style={{ color: '#1e293b', fontWeight: 500 }}>{position.department}</span>
              </div>
              <div>
                <span style={{ color: '#94a3b8', display: 'block', fontSize: '11px', fontWeight: 600 }}>EXPERIENCE RANGE</span>
                <span style={{ color: '#1e293b', fontWeight: 500 }}>{position.minYearsExperience} to {position.maxYearsExperience} years</span>
              </div>
              <div>
                <span style={{ color: '#94a3b8', display: 'block', fontSize: '11px', fontWeight: 600 }}>EMPLOYMENT TYPE</span>
                <span style={{ color: '#1e293b', fontWeight: 500 }}>{position.employmentType} ({position.workplaceType})</span>
              </div>
              <div>
                <span style={{ color: '#94a3b8', display: 'block', fontSize: '11px', fontWeight: 600 }}>LOCATION</span>
                <span style={{ color: '#1e293b', fontWeight: 500 }}>{position.location}</span>
              </div>
              <div>
                <span style={{ color: '#94a3b8', display: 'block', fontSize: '11px', fontWeight: 600 }}>OPEN VACANCIES</span>
                <span style={{ color: '#1e293b', fontWeight: 500 }}>{position.vacancies}</span>
              </div>
              {position.hiringManagerName && (
                <div>
                  <span style={{ color: '#94a3b8', display: 'block', fontSize: '11px', fontWeight: 600 }}>HIRING MANAGER</span>
                  <span style={{ color: '#1e293b', fontWeight: 500 }}>{position.hiringManagerName}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Requirements */}
      {activeTab === 'requirements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Skills */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0f172a', marginBottom: '1rem' }}>
              Competencies & Skills
            </h3>

            <div style={{ marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: '0.5rem' }}>
                Required Skills
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {position.requiredSkills.length > 0 ? (
                  position.requiredSkills.map((skill) => (
                    <span key={skill} className="skill-chip">
                      {skill}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: '13px', color: '#94a3b8' }}>None listed</span>
                )}
              </div>
            </div>

            {position.preferredSkills.length > 0 && (
              <div>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: '0.5rem' }}>
                  Preferred / Bonus Skills
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {position.preferredSkills.map((skill) => (
                    <span key={skill} className="skill-chip" style={{ background: '#f8fafc', borderColor: '#cbd5e1' }}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Duties & Qualifications */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
            <div className="card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.75rem' }}>
                Key Responsibilities
              </h3>
              {position.responsibilities.length > 0 ? (
                <ul style={{ paddingLeft: '1.25rem', fontSize: '13px', color: '#334155', lineHeight: '1.8' }}>
                  {position.responsibilities.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ fontSize: '13px', color: '#94a3b8' }}>No specific duties specified.</p>
              )}
            </div>

            <div className="card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.75rem' }}>
                Qualifications
              </h3>
              {position.qualifications.length > 0 ? (
                <ul style={{ paddingLeft: '1.25rem', fontSize: '13px', color: '#334155', lineHeight: '1.8' }}>
                  {position.qualifications.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ fontSize: '13px', color: '#94a3b8' }}>No specific qualifications specified.</p>
              )}

              {position.preferredQualifications.length > 0 && (
                <>
                  <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', marginTop: '1rem', marginBottom: '0.5rem' }}>
                    Preferred Qualifications
                  </h4>
                  <ul style={{ paddingLeft: '1.25rem', fontSize: '13px', color: '#64748b', lineHeight: '1.8' }}>
                    {position.preferredQualifications.map((pq, i) => (
                      <li key={i}>{pq}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Framework */}
      {activeTab === 'framework' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <WeightageMeter
            criteria={(position.criteria || []).map((c) => ({
              id: c.id,
              name: c.name,
              description: c.description ?? '',
              weight: c.weight,
              mandatory: false,
              evidenceGuidance: c.evaluationGuide ?? '',
              order: 1,
            }))}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {position.criteria && position.criteria.length > 0 ? (
              position.criteria.map((crit, idx) => (
                <div
                  key={crit.id}
                  className="card"
                  style={{ padding: '1.25rem', background: '#ffffff' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                      <span className="criteria-order-badge">#{idx + 1}</span>
                      <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#0f172a' }}>{crit.name}</h4>
                      <Badge variant="neutral">{crit.category}</Badge>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 700, color: '#6366f1', fontSize: '14px' }}>
                      <Percent size={14} />
                      <span>{crit.weight}%</span>
                    </div>
                  </div>

                  {crit.description && (
                    <p style={{ fontSize: '13px', color: '#475569', lineHeight: '1.6', marginBottom: '0.5rem' }}>
                      {crit.description}
                    </p>
                  )}

                  {crit.evaluationGuide && (
                    <div className="criteria-evidence-box" style={{ marginTop: '0.5rem' }}>
                      <FileCheck2 size={14} className="evidence-icon" />
                      <div className="evidence-text">
                        <span className="evidence-label">Assessment Guide:</span> {crit.evaluationGuide}
                      </div>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="placeholder-card" style={{ padding: '2rem', textAlign: 'center' }}>
                <p style={{ color: '#64748b' }}>No evaluation criteria configured for this position.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={actionModal.isOpen}
        title={
          actionModal.type === 'close'
            ? 'Close Job Position'
            : actionModal.type === 'archive'
            ? 'Archive Job Position'
            : 'Restore Job Position'
        }
        description={
          actionModal.type === 'close'
            ? `Are you sure you want to close "${position.title}"? Closed positions stop receiving new candidates.`
            : actionModal.type === 'archive'
            ? `Are you sure you want to archive "${position.title}"? Archived positions are preserved for record keeping.`
            : `Are you sure you want to restore "${position.title}"? It will be restored as a Draft position.`
        }
        confirmLabel={
          actionModal.type === 'close'
            ? 'Close Position'
            : actionModal.type === 'archive'
            ? 'Archive'
            : 'Restore to Draft'
        }
        variant={actionModal.type === 'close' || actionModal.type === 'archive' ? 'danger' : 'primary'}
        onConfirm={handleConfirmAction}
        onCancel={() => setActionModal({ isOpen: false, type: null })}
      />
    </div>
  );
};
