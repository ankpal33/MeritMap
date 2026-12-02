import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Briefcase,
  MapPin,
  Clock,
  LayoutGrid,
  List,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Archive,
  PlayCircle,
  PauseCircle,
  XCircle,
  Copy,
  Edit3,
  Eye,
  ShieldAlert,
} from 'lucide-react';
import { usePositionsList } from './usePositionsList';
import { SUGGESTED_DEPARTMENTS, type Position, type PositionStatus } from '../../services/api/positionsApi';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';

export const PositionsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    positions,
    loading,
    error,
    role,
    hasAccess,
    isReadOnly,
    canViewDrafts,
    canMutate,
    reload,
    pausePosition,
    reopenPosition,
    closePosition,
    archivePosition,
    restorePosition,
    duplicatePosition,
  } = usePositionsList();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal states for destructive / state-changing confirmations
  const [actionModal, setActionModal] = useState<{
    isOpen: boolean;
    type: 'close' | 'archive' | 'restore' | null;
    position?: Position;
  }>({
    isOpen: false,
    type: null,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // If role is interviewer, show access denied banner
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
          <p style={{ color: '#64748b', maxWidth: '420px', margin: '0 auto' }}>
            The Interviewer role does not have access to view or manage job positions. Please contact your organization administrator if you need expanded permissions.
          </p>
        </div>
      </div>
    );
  }

  // Filter positions (for viewers, also guarantee drafts are excluded)
  const visiblePositions = canViewDrafts
    ? positions
    : positions.filter((p) => p.status !== 'draft');

  // Build department options from positions + suggestions
  const departments = [
    'All',
    ...Array.from(
      new Set([
        ...positions.map((p) => p.department),
        ...SUGGESTED_DEPARTMENTS,
      ]),
    ).filter(Boolean).sort(),
  ];

  // Filter based on search, department, and status
  const filteredPositions = visiblePositions.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.location.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDept = selectedDept === 'All' || p.department === selectedDept;

    const matchesStatus =
      selectedStatus === 'All' ||
      p.status.toLowerCase() === selectedStatus.toLowerCase();

    return matchesSearch && matchesDept && matchesStatus;
  });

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

  const handleDuplicate = async (position: Position) => {
    const result = await duplicatePosition(position);
    if (result.ok && result.newPosition) {
      showToast(`Duplicated "${position.title}" as new Draft.`);
    } else {
      showToast(result.error ?? 'Failed to duplicate position.');
    }
  };

  const handleTogglePause = async (position: Position) => {
    if (position.status === 'paused') {
      const result = await reopenPosition(position);
      if (result.ok) showToast(`Reopened position "${position.title}".`);
      else showToast(result.error ?? 'Failed to reopen position.');
    } else if (position.status === 'open') {
      const result = await pausePosition(position);
      if (result.ok) showToast(`Paused position "${position.title}".`);
      else showToast(result.error ?? 'Failed to pause position.');
    }
  };

  const handleConfirmAction = async () => {
    if (!actionModal.position) return;
    const pos = actionModal.position;

    if (actionModal.type === 'close') {
      const result = await closePosition(pos);
      if (result.ok) showToast(`Position "${pos.title}" closed.`);
      else showToast(result.error ?? 'Failed to close position.');
    } else if (actionModal.type === 'archive') {
      const result = await archivePosition(pos);
      if (result.ok) showToast(`Position "${pos.title}" archived.`);
      else showToast(result.error ?? 'Failed to archive position.');
    } else if (actionModal.type === 'restore') {
      const result = await restorePosition(pos);
      if (result.ok) showToast(`Position "${pos.title}" restored as Draft.`);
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

  const statusTabs = canViewDrafts
    ? ['All', 'Open', 'Draft', 'Paused', 'Closed', 'Archived']
    : ['All', 'Open', 'Paused', 'Closed', 'Archived'];

  return (
    <div className="page-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="page-toast-notification">
          <CheckCircle2 size={16} color="#10b981" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="page-header-banner">
        <div>
          <h1 className="page-title">Positions</h1>
          <p className="page-subtitle">
            Manage open roles, define structured criteria, and configure evaluation rubrics.
          </p>
        </div>

        {canMutate && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => navigate('/positions/new')}
            >
              Create Position
            </Button>
          </div>
        )}
      </div>

      {/* Error Banner with Retry */}
      {error && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            borderRadius: '8px',
            padding: '0.875rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <AlertTriangle size={18} />
            <span style={{ fontSize: '14px', fontWeight: 500 }}>{error}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={reload} icon={<RotateCcw size={14} />}>
            Retry
          </Button>
        </div>
      )}

      {/* Filters and Controls Card */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          {/* Search Input */}
          <div style={{ position: 'relative', minWidth: '260px', flex: 1 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
              }}
            />
            <input
              type="text"
              placeholder="Search by title, department, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="header-search-input"
              style={{ width: '100%', height: '36px', paddingLeft: '32px' }}
            />
          </div>

          {/* Department Filter Select */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>Department:</span>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="form-select"
              style={{ height: '36px', padding: '0 0.75rem', width: 'auto', minWidth: '160px' }}
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter Tabs */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.375rem',
              background: '#f1f5f9',
              padding: '3px',
              borderRadius: '8px',
            }}
          >
            {statusTabs.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setSelectedStatus(status)}
                className={`btn btn-sm ${
                  selectedStatus.toLowerCase() === status.toLowerCase() ? 'btn-primary' : 'btn-subtle'
                }`}
                style={{ padding: '0.25rem 0.625rem', fontSize: '12px' }}
              >
                {status}
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '2px',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              padding: '2px',
            }}
          >
            <button
              type="button"
              className={`criteria-btn-action ${viewMode === 'grid' ? 'active' : ''}`}
              style={viewMode === 'grid' ? { background: '#eef2ff', color: '#6366f1' } : undefined}
              onClick={() => setViewMode('grid')}
              title="Grid Card View"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              className={`criteria-btn-action ${viewMode === 'table' ? 'active' : ''}`}
              style={viewMode === 'table' ? { background: '#eef2ff', color: '#6366f1' } : undefined}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="placeholder-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <p style={{ color: '#64748b' }}>Loading positions...</p>
        </div>
      ) : filteredPositions.length === 0 ? (
        <div className="placeholder-card" style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
          <div className="placeholder-icon" style={{ margin: '0 auto 1rem' }}>
            <Briefcase size={28} />
          </div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#1e293b', marginBottom: '0.375rem' }}>
            {searchQuery || selectedDept !== 'All' || selectedStatus !== 'All'
              ? 'No matching positions found'
              : 'No positions created yet'}
          </h3>
          <p style={{ color: '#64748b', maxWidth: '380px', margin: '0 auto 1.25rem' }}>
            {searchQuery || selectedDept !== 'All' || selectedStatus !== 'All'
              ? 'Try adjusting your search criteria or resetting the filters.'
              : 'Create your first job position to define requirements and evaluation rubrics.'}
          </p>
          {canMutate && !searchQuery && selectedDept === 'All' && selectedStatus === 'All' && (
            <Button
              variant="primary"
              icon={<Plus size={15} />}
              onClick={() => navigate('/positions/new')}
            >
              Create Position
            </Button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Cards View */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {filteredPositions.map((pos) => (
            <div
              key={pos.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '1.25rem',
                transition: 'box-shadow 0.2s',
                cursor: 'pointer',
              }}
              onClick={() => navigate(`/positions/${pos.id}`)}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        color: '#6366f1',
                        letterSpacing: '0.05em',
                      }}
                    >
                      {pos.department}
                    </span>
                    <h3
                      style={{
                        fontSize: '1.125rem',
                        fontWeight: 600,
                        color: '#0f172a',
                        marginTop: '2px',
                        marginBottom: '4px',
                      }}
                    >
                      {pos.title}
                    </h3>
                  </div>
                  {getStatusBadge(pos.status)}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', marginBottom: '1rem', fontSize: '13px', color: '#64748b' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <MapPin size={14} color="#94a3b8" />
                    <span>{pos.location} ({pos.workplaceType})</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Clock size={14} color="#94a3b8" />
                    <span>
                      {pos.minYearsExperience}–{pos.maxYearsExperience} yrs exp • {pos.employmentType}
                    </span>
                  </div>
                  {pos.hiringManagerName && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '12px', color: '#94a3b8' }}>HM:</span>
                      <span style={{ fontSize: '13px', color: '#475569', fontWeight: 500 }}>
                        {pos.hiringManagerName}
                      </span>
                    </div>
                  )}
                </div>

                {pos.summary && (
                  <p
                    style={{
                      fontSize: '13px',
                      color: '#475569',
                      lineHeight: '1.5',
                      marginBottom: '1rem',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {pos.summary}
                  </p>
                )}
              </div>

              {/* Card Footer Actions */}
              <div
                style={{
                  borderTop: '1px solid #f1f5f9',
                  paddingTop: '0.75rem',
                  marginTop: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                  Updated {formatDate(pos.updatedAt)}
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  {canMutate && (
                    <>
                      <button
                        type="button"
                        className="criteria-btn-action"
                        onClick={() => navigate(`/positions/${pos.id}/edit`)}
                        title="Edit position"
                      >
                        <Edit3 size={14} />
                      </button>

                      <button
                        type="button"
                        className="criteria-btn-action"
                        onClick={() => handleDuplicate(pos)}
                        title="Duplicate as new Draft"
                      >
                        <Copy size={14} />
                      </button>

                      {(pos.status === 'open' || pos.status === 'paused') && (
                        <button
                          type="button"
                          className="criteria-btn-action"
                          onClick={() => handleTogglePause(pos)}
                          title={pos.status === 'paused' ? 'Reopen position' : 'Pause position'}
                        >
                          {pos.status === 'paused' ? (
                            <PlayCircle size={14} color="#10b981" />
                          ) : (
                            <PauseCircle size={14} color="#f59e0b" />
                          )}
                        </button>
                      )}

                      {(pos.status === 'open' || pos.status === 'paused') && (
                        <button
                          type="button"
                          className="criteria-btn-action"
                          onClick={() => setActionModal({ isOpen: true, type: 'close', position: pos })}
                          title="Close position"
                        >
                          <XCircle size={14} color="#ef4444" />
                        </button>
                      )}

                      {(pos.status === 'draft' || pos.status === 'closed') && (
                        <button
                          type="button"
                          className="criteria-btn-action"
                          onClick={() => setActionModal({ isOpen: true, type: 'archive', position: pos })}
                          title="Archive position"
                        >
                          <Archive size={14} color="#64748b" />
                        </button>
                      )}

                      {pos.status === 'archived' && (
                        <button
                          type="button"
                          className="criteria-btn-action"
                          onClick={() => setActionModal({ isOpen: true, type: 'restore', position: pos })}
                          title="Restore to Draft"
                        >
                          <RotateCcw size={14} color="#6366f1" />
                        </button>
                      )}
                    </>
                  )}

                  <button
                    type="button"
                    className="criteria-btn-action"
                    onClick={() => navigate(`/positions/${pos.id}`)}
                    title="View details"
                  >
                    <Eye size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="card" style={{ overflowX: 'auto', padding: 0 }}>
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', fontSize: '12px', color: '#64748b' }}>
                <th style={{ padding: '0.75rem 1rem' }}>Position Title</th>
                <th style={{ padding: '0.75rem 1rem' }}>Department</th>
                <th style={{ padding: '0.75rem 1rem' }}>Location</th>
                <th style={{ padding: '0.75rem 1rem' }}>Experience</th>
                <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                <th style={{ padding: '0.75rem 1rem' }}>Updated</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPositions.map((pos) => (
                <tr
                  key={pos.id}
                  style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}
                  onClick={() => navigate(`/positions/${pos.id}`)}
                >
                  <td style={{ padding: '0.875rem 1rem' }}>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{pos.title}</div>
                    {pos.hiringManagerName && (
                      <div style={{ fontSize: '12px', color: '#64748b' }}>HM: {pos.hiringManagerName}</div>
                    )}
                  </td>
                  <td style={{ padding: '0.875rem 1rem', fontSize: '13px', color: '#475569' }}>
                    {pos.department}
                  </td>
                  <td style={{ padding: '0.875rem 1rem', fontSize: '13px', color: '#475569' }}>
                    {pos.location} ({pos.workplaceType})
                  </td>
                  <td style={{ padding: '0.875rem 1rem', fontSize: '13px', color: '#475569' }}>
                    {pos.minYearsExperience}–{pos.maxYearsExperience} yrs
                  </td>
                  <td style={{ padding: '0.875rem 1rem' }}>{getStatusBadge(pos.status)}</td>
                  <td style={{ padding: '0.875rem 1rem', fontSize: '12px', color: '#94a3b8' }}>
                    {formatDate(pos.updatedAt)}
                  </td>
                  <td
                    style={{ padding: '0.875rem 1rem', textAlign: 'right' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
                      {canMutate && (
                        <>
                          <button
                            type="button"
                            className="criteria-btn-action"
                            onClick={() => navigate(`/positions/${pos.id}/edit`)}
                            title="Edit"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="criteria-btn-action"
                            onClick={() => handleDuplicate(pos)}
                            title="Duplicate"
                          >
                            <Copy size={14} />
                          </button>
                          {(pos.status === 'draft' || pos.status === 'closed') && (
                            <button
                              type="button"
                              className="criteria-btn-action"
                              onClick={() => setActionModal({ isOpen: true, type: 'archive', position: pos })}
                              title="Archive"
                            >
                              <Archive size={14} />
                            </button>
                          )}
                          {pos.status === 'archived' && (
                            <button
                              type="button"
                              className="criteria-btn-action"
                              onClick={() => setActionModal({ isOpen: true, type: 'restore', position: pos })}
                              title="Restore"
                            >
                              <RotateCcw size={14} />
                            </button>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        className="criteria-btn-action"
                        onClick={() => navigate(`/positions/${pos.id}`)}
                        title="View"
                      >
                        <Eye size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
            ? `Are you sure you want to close "${actionModal.position?.title}"? Closed positions stop receiving candidates.`
            : actionModal.type === 'archive'
            ? `Are you sure you want to archive "${actionModal.position?.title}"? Archived positions are preserved for record keeping.`
            : `Are you sure you want to restore "${actionModal.position?.title}"? It will be restored as a Draft position.`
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
