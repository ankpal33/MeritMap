import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Briefcase,
  MapPin,
  Users,
  Eye,
  Edit3,
  Copy,
  PauseCircle,
  PlayCircle,
  XCircle,
  Clock,
  Calendar,
  LayoutGrid,
  List,
  Sparkles,
  RotateCcw,
  CheckCircle2
} from 'lucide-react';
import { Position, PositionStatus } from '../../types';
import { positionsService } from '../../services/positionsService';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';

export const PositionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [positions, setPositions] = useState<Position[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal states
  const [actionModal, setActionModal] = useState<{
    isOpen: boolean;
    type: 'close' | 'pause' | 'reopen' | 'reset' | null;
    position?: Position;
  }>({
    isOpen: false,
    type: null
  });

  const loadPositions = () => {
    const list = positionsService.getPositions();
    setPositions(list);
  };

  useEffect(() => {
    loadPositions();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Departments list extracted from positions
  const departments = ['All', ...Array.from(new Set(positions.map((p) => p.department)))];

  // Filter positions
  const filteredPositions = positions.filter((p) => {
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

  const handleDuplicate = (position: Position) => {
    const duplicated = positionsService.duplicatePosition(position.id);
    if (duplicated) {
      loadPositions();
      showToast(`Duplicated "${position.title}" as draft.`);
    }
  };

  const handleTogglePause = (position: Position) => {
    const newStatus: PositionStatus = position.status === 'Paused' ? 'Open' : 'Paused';
    positionsService.updatePositionStatus(position.id, newStatus);
    loadPositions();
    showToast(
      newStatus === 'Paused'
        ? `Paused position "${position.title}".`
        : `Reopened position "${position.title}".`
    );
  };

  const handleConfirmAction = () => {
    if (!actionModal.position && actionModal.type !== 'reset') return;

    if (actionModal.type === 'close' && actionModal.position) {
      positionsService.updatePositionStatus(actionModal.position.id, 'Closed');
      loadPositions();
      showToast(`Position "${actionModal.position.title}" marked as Closed.`);
    } else if (actionModal.type === 'reset') {
      const resetList = positionsService.resetToDefaults();
      setPositions(resetList);
      showToast('Reset positions to default benchmark catalog.');
    }

    setActionModal({ isOpen: false, type: null });
  };

  const formatDate = (isoString?: string) => {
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

      {/* Page Header */}
      <div className="page-header-banner">
        <div>
          <h1 className="page-title">Positions</h1>
          <p className="page-subtitle">
            Manage open roles and define what great candidates look like.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Button
            variant="secondary"
            icon={<RotateCcw size={14} />}
            onClick={() => setActionModal({ isOpen: true, type: 'reset' })}
            title="Reset positions to default templates"
          >
            Reset Catalog
          </Button>

          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={() => navigate('/positions/new')}
          >
            Create Position
          </Button>
        </div>
      </div>

      {/* Filters and Controls Card */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          {/* Search Input */}
          <div style={{ position: 'relative', minWidth: '280px', flex: 1 }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
            />
            <input
              type="text"
              placeholder="Search by job title, department, or location..."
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', background: '#f1f5f9', padding: '3px', borderRadius: '8px' }}>
            {['All', 'Open', 'Draft', 'Paused', 'Closed'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setSelectedStatus(status)}
                className={`btn btn-sm ${
                  selectedStatus === status ? 'btn-primary' : 'btn-subtle'
                }`}
                style={{ padding: '0.25rem 0.625rem', fontSize: '12px' }}
              >
                {status}
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '2px' }}>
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

      {/* Positions Display */}
      {filteredPositions.length === 0 ? (
        <div className="placeholder-card">
          <div className="placeholder-icon">
            <Briefcase size={26} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#0f172a' }}>
            No matching positions found
          </h3>
          <p style={{ fontSize: '0.875rem', color: '#64748b', maxWidth: '420px' }}>
            Try adjusting your search query, department, or status filters, or create a new job position.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedDept('All');
                setSelectedStatus('All');
              }}
            >
              Clear Filters
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={() => navigate('/positions/new')}
            >
              Create Position
            </Button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid / Card View */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.25rem' }}>
          {filteredPositions.map((pos) => (
            <div
              key={pos.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease'
              }}
            >
              {/* Card Body */}
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {getStatusBadge(pos.status)}
                      <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 500 }}>
                        {pos.employmentType || pos.type}
                      </span>
                    </div>
                    <h3
                      style={{
                        fontSize: '1.1rem',
                        fontWeight: 600,
                        color: '#0f172a',
                        cursor: 'pointer',
                        lineHeight: 1.3
                      }}
                      onClick={() => navigate(`/positions/${pos.id}`)}
                    >
                      {pos.title}
                    </h3>
                  </div>
                </div>

                {/* Details Line */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', fontSize: '13px', color: '#64748b' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Briefcase size={14} color="#94a3b8" />
                    <span>{pos.department}</span>
                    <span>•</span>
                    <span>{pos.minExperience}-{pos.maxExperience} yrs exp</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <MapPin size={14} color="#94a3b8" />
                    <span>{pos.location} ({pos.workplaceType || 'Hybrid'})</span>
                  </div>
                </div>

                {/* Skills tags preview */}
                {pos.requiredSkills && pos.requiredSkills.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                    {pos.requiredSkills.slice(0, 3).map((skill, i) => (
                      <span key={i} className="skill-chip" style={{ fontSize: '11px', padding: '2px 6px' }}>
                        {skill}
                      </span>
                    ))}
                    {pos.requiredSkills.length > 3 && (
                      <span style={{ fontSize: '11px', color: '#94a3b8', alignSelf: 'center' }}>
                        +{pos.requiredSkills.length - 3} more
                      </span>
                    )}
                  </div>
                )}

                {/* Rubric evaluation criteria count */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Avatar src={pos.hiringManager?.avatar} name={pos.hiringManager?.name || 'HM'} size="sm" />
                    <span style={{ fontSize: '12px', color: '#475569' }}>
                      {pos.hiringManager?.name || 'Lead Manager'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '12px', color: '#6366f1', fontWeight: 600 }}>
                    <Sparkles size={13} />
                    <span>{pos.evaluationCriteria?.length || 0} Criteria Defined</span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div
                className="card-footer"
                style={{
                  padding: '0.75rem 1.25rem',
                  background: '#fafbfc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid #e2e8f0'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '12px', color: '#64748b' }}>
                  <Users size={14} color="#6366f1" />
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{pos.candidatesCount}</span> candidates
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <button
                    type="button"
                    className="criteria-btn-action"
                    onClick={() => navigate(`/positions/${pos.id}`)}
                    title="View details"
                  >
                    <Eye size={15} />
                  </button>

                  <button
                    type="button"
                    className="criteria-btn-action"
                    onClick={() => navigate(`/positions/${pos.id}/edit`)}
                    title="Edit position"
                  >
                    <Edit3 size={15} />
                  </button>

                  <button
                    type="button"
                    className="criteria-btn-action"
                    onClick={() => handleDuplicate(pos)}
                    title="Duplicate as draft"
                  >
                    <Copy size={14} />
                  </button>

                  {pos.status !== 'Closed' && (
                    <button
                      type="button"
                      className="criteria-btn-action"
                      onClick={() => handleTogglePause(pos)}
                      title={pos.status === 'Paused' ? 'Reopen position' : 'Pause position'}
                    >
                      {pos.status === 'Paused' ? (
                        <PlayCircle size={15} color="#10b981" />
                      ) : (
                        <PauseCircle size={15} color="#f59e0b" />
                      )}
                    </button>
                  )}

                  {pos.status !== 'Closed' && (
                    <button
                      type="button"
                      className="criteria-btn-action delete"
                      onClick={() => setActionModal({ isOpen: true, type: 'close', position: pos })}
                      title="Close position"
                    >
                      <XCircle size={15} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Job Title & Location</th>
                  <th>Department</th>
                  <th>Type & Exp</th>
                  <th>Candidates</th>
                  <th>Status</th>
                  <th>Created / Updated</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPositions.map((pos) => (
                  <tr key={pos.id}>
                    <td>
                      <div className="position-title-cell">
                        <span
                          className="position-name"
                          style={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/positions/${pos.id}`)}
                        >
                          {pos.title}
                        </span>
                        <div className="position-meta-line">
                          <span>{pos.location}</span>
                          <span>•</span>
                          <span>{pos.workplaceType || 'Hybrid'}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 500, color: '#334155' }}>{pos.department}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '12px' }}>
                        <span style={{ fontWeight: 600, color: '#0f172a' }}>{pos.employmentType || pos.type}</span>
                        <span style={{ color: '#64748b' }}>{pos.minExperience}-{pos.maxExperience} yrs</span>
                      </div>
                    </td>
                    <td>
                      <div className="candidate-count-pill">
                        <Users size={14} color="#6366f1" />
                        <span>{pos.candidatesCount}</span>
                      </div>
                    </td>
                    <td>{getStatusBadge(pos.status)}</td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '11px', color: '#64748b' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={11} />
                          <span>{formatDate(pos.createdAt)}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={11} />
                          <span>{pos.lastUpdated || formatDate(pos.updatedAt)}</span>
                        </div>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<Eye size={13} />}
                          onClick={() => navigate(`/positions/${pos.id}`)}
                        >
                          View
                        </Button>
                        <Button
                          variant="subtle"
                          size="sm"
                          icon={<Edit3 size={13} />}
                          onClick={() => navigate(`/positions/${pos.id}/edit`)}
                          title="Edit"
                        />
                        <Button
                          variant="subtle"
                          size="sm"
                          icon={<Copy size={13} />}
                          onClick={() => handleDuplicate(pos)}
                          title="Duplicate"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmationModal
        isOpen={actionModal.isOpen && actionModal.type === 'close'}
        title="Close Position?"
        description={`Are you sure you want to close "${actionModal.position?.title}"? Closed positions will no longer accept new candidate applications.`}
        confirmLabel="Close Position"
        variant="danger"
        onConfirm={handleConfirmAction}
        onCancel={() => setActionModal({ isOpen: false, type: null })}
      />

      <ConfirmationModal
        isOpen={actionModal.isOpen && actionModal.type === 'reset'}
        title="Reset Position Catalog?"
        description="This will restore all default enterprise job templates and clear custom edits from localStorage."
        confirmLabel="Reset Catalog"
        variant="warning"
        onConfirm={handleConfirmAction}
        onCancel={() => setActionModal({ isOpen: false, type: null })}
      />
    </div>
  );
};

export default PositionsPage;
