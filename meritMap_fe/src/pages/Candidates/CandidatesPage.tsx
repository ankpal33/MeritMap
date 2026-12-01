import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  UploadCloud,
  Users,
  LayoutGrid,
  List,
  RotateCcw,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { Candidate, Position, ApplicationStatus } from '../../types';
import { candidatesService } from '../../services/candidatesService';
import { positionsService } from '../../services/positionsService';
import { Button } from '../../components/common/Button';
import { CandidateFilters } from '../../components/candidates/CandidateFilters';
import { CandidateTable } from '../../components/candidates/CandidateTable';
import { CandidateCard } from '../../components/candidates/CandidateCard';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';

export const CandidatesPage: React.FC = () => {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPositionId, setSelectedPositionId] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedExpRange, setSelectedExpRange] = useState('All');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const loadData = () => {
    setCandidates(candidatesService.getCandidates());
    setPositions(positionsService.getPositions());
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedPositionId('All');
    setSelectedStatus('All');
    setSelectedExpRange('All');
  };

  const handleResetDefaults = () => {
    const list = candidatesService.resetToDefaults();
    setCandidates(list);
    setResetModalOpen(false);
    showToast('Reset candidates database to baseline dossiers.');
  };

  // Filter candidates
  const filteredCandidates = candidates.filter((c) => {
    // 1. Search filter
    const q = searchQuery.toLowerCase();
    const skillsList = (c.extractedProfile?.skills || []).map((s) => s.name.toLowerCase()).join(' ');
    const matchesSearch =
      !searchQuery ||
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.designation.toLowerCase().includes(q) ||
      c.currentCompany.toLowerCase().includes(q) ||
      skillsList.includes(q);

    // 2. Position filter
    const matchesPos =
      selectedPositionId === 'All' || c.positionId === selectedPositionId;

    // 3. Status filter
    const matchesStatus =
      selectedStatus === 'All' ||
      c.applicationStatus.toLowerCase() === selectedStatus.toLowerCase();

    // 4. Experience filter
    let matchesExp = true;
    if (selectedExpRange === '0-3') {
      matchesExp = c.totalExperience >= 0 && c.totalExperience <= 3;
    } else if (selectedExpRange === '4-7') {
      matchesExp = c.totalExperience >= 4 && c.totalExperience <= 7;
    } else if (selectedExpRange === '8-11') {
      matchesExp = c.totalExperience >= 8 && c.totalExperience <= 11;
    } else if (selectedExpRange === '12+') {
      matchesExp = c.totalExperience >= 12;
    }

    return matchesSearch && matchesPos && matchesStatus && matchesExp;
  });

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
          <h1 className="page-title">Candidates</h1>
          <p className="page-subtitle">
            Manage candidate profiles and evaluate experience against your hiring requirements.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Button
            variant="secondary"
            icon={<RotateCcw size={14} />}
            onClick={() => setResetModalOpen(true)}
            title="Reset candidate database to sample dossiers"
          >
            Reset Database
          </Button>

          <Button
            variant="secondary"
            icon={<Users size={15} />}
            onClick={() => navigate('/candidates/compare')}
            title="Compare multiple candidates against position rubric"
          >
            Compare Candidates
          </Button>

          <Button
            variant="secondary"
            icon={<UploadCloud size={15} />}
            onClick={() => navigate('/candidates/new?tab=upload')}
          >
            Upload CVs
          </Button>

          <Button
            variant="primary"
            icon={<UserPlus size={16} />}
            onClick={() => navigate('/candidates/new')}
          >
            Add Candidate
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <CandidateFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedPositionId={selectedPositionId}
        onPositionChange={setSelectedPositionId}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        selectedExpRange={selectedExpRange}
        onExpRangeChange={setSelectedExpRange}
        positions={positions}
        onResetFilters={handleResetFilters}
      />

      {/* View Switcher & Result Count Line */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px' }}>
        <div style={{ fontSize: '13px', color: '#64748b' }}>
          Showing <strong style={{ color: '#0f172a' }}>{filteredCandidates.length}</strong> of{' '}
          {candidates.length} candidate portfolios
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '2px', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '2px', background: '#ffffff' }}>
          <button
            type="button"
            className={`criteria-btn-action ${viewMode === 'table' ? 'active' : ''}`}
            style={viewMode === 'table' ? { background: '#eef2ff', color: '#6366f1' } : undefined}
            onClick={() => setViewMode('table')}
            title="Table View"
          >
            <List size={16} />
          </button>
          <button
            type="button"
            className={`criteria-btn-action ${viewMode === 'grid' ? 'active' : ''}`}
            style={viewMode === 'grid' ? { background: '#eef2ff', color: '#6366f1' } : undefined}
            onClick={() => setViewMode('grid')}
            title="Grid View"
          >
            <LayoutGrid size={15} />
          </button>
        </div>
      </div>

      {/* Display List / Table */}
      {filteredCandidates.length === 0 ? (
        <div className="placeholder-card">
          <div className="placeholder-icon">
            <Users size={26} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#0f172a' }}>
            No candidate records found
          </h3>
          <p style={{ fontSize: '0.875rem', color: '#64748b', maxWidth: '420px' }}>
            Try clearing or adjusting your search filters, or upload candidate CVs to start evaluating profiles.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
            <Button variant="secondary" size="sm" onClick={handleResetFilters}>
              Clear Filters
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<UploadCloud size={14} />}
              onClick={() => navigate('/candidates/new?tab=upload')}
            >
              Upload CVs
            </Button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <CandidateTable candidates={filteredCandidates} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.25rem' }}>
          {filteredCandidates.map((c) => (
            <CandidateCard key={c.id} candidate={c} />
          ))}
        </div>
      )}

      {/* Reset Confirmation Modal */}
      <ConfirmationModal
        isOpen={resetModalOpen}
        title="Reset Candidate Records?"
        description="This will restore default benchmark candidate portfolios and clear custom uploads."
        confirmLabel="Reset Database"
        variant="warning"
        onConfirm={handleResetDefaults}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  );
};

export default CandidatesPage;
