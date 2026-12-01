import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Video,
  Plus,
  CheckCircle,
  FileText,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sliders,
  Users
} from 'lucide-react';
import { Interview, Position, Candidate, AssignedInterviewer, DEMO_INTERVIEWERS } from '../../types';
import { interviewService, InterviewSummaryMetrics } from '../../services/interviews/interviewService';
import { positionsService } from '../../services/positionsService';
import { candidatesService } from '../../services/candidatesService';
import { InterviewCard } from '../../components/interviews/InterviewCard';
import { InterviewCreationWizard } from '../../components/interviews/InterviewCreationWizard';
import { Button } from '../../components/common/Button';

export const InterviewsPage: React.FC = () => {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [metrics, setMetrics] = useState<InterviewSummaryMetrics>(interviewService.getSummaryMetrics());

  // Filter states
  const [activeTab, setActiveTab] = useState<'all' | 'upcoming' | 'in_progress' | 'completed' | 'cancelled'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPosId, setSelectedPosId] = useState('All');
  const [selectedCandId, setSelectedCandId] = useState('All');
  const [selectedRound, setSelectedRound] = useState('All');
  const [selectedInterviewerId, setSelectedInterviewerId] = useState('All');

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadData = () => {
    setInterviews(interviewService.getInterviews());
    setPositions(positionsService.getPositions());
    setCandidates(candidatesService.getCandidates());
    setMetrics(interviewService.getSummaryMetrics());
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleResetSeed = () => {
    if (window.confirm('Reset interview schedule and scorecards to initial demo data?')) {
      interviewService.resetToSeed();
      loadData();
      showToast('Interview data reset to demo seeds.');
    }
  };

  const handleCancelInterview = (interview: Interview) => {
    const reason = window.prompt(`Enter cancellation reason for "${interview.title}":`, 'Candidate schedule conflict');
    if (reason !== null) {
      interviewService.cancelInterview(interview.id, reason);
      loadData();
      showToast(`Interview "${interview.title}" marked as cancelled.`);
    }
  };

  const handleCompleteInterview = (interview: Interview) => {
    interviewService.completeInterview(interview.id);
    loadData();
    showToast(`Interview "${interview.title}" marked as completed.`);
  };

  const filteredInterviews = interviews.filter((inv) => {
    const today = new Date().toISOString().split('T')[0];

    // Tab filter
    if (activeTab === 'upcoming' && (inv.status !== 'Scheduled' || inv.date < today)) return false;
    if (activeTab === 'in_progress' && inv.status !== 'In Progress') return false;
    if (activeTab === 'completed' && inv.status !== 'Completed') return false;
    if (activeTab === 'cancelled' && inv.status !== 'Cancelled') return false;

    // Search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchCandidate = inv.candidateName.toLowerCase().includes(q);
      const matchTitle = inv.title.toLowerCase().includes(q);
      const matchPos = inv.positionTitle.toLowerCase().includes(q);
      if (!matchCandidate && !matchTitle && !matchPos) return false;
    }

    // Position filter
    if (selectedPosId !== 'All' && inv.positionId !== selectedPosId) return false;

    // Candidate filter
    if (selectedCandId !== 'All' && inv.candidateId !== selectedCandId) return false;

    // Round filter
    if (selectedRound !== 'All' && inv.round !== selectedRound) return false;

    // Interviewer filter
    if (selectedInterviewerId !== 'All') {
      const hasInv = inv.assignedInterviewers.some((i) => i.id === selectedInterviewerId);
      if (!hasInv) return false;
    }

    return true;
  });

  return (
    <div className="page-container">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="scorecard-toast">
          <CheckCircle2 size={16} color="#10b981" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="page-header-banner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h1 className="page-title">Interview Management & Intelligence</h1>
            <span className="eval-ai-badge">Phase 6 Active</span>
          </div>
          <p className="page-subtitle">
            Plan evaluation rounds, coordinate structured interview kits, and calibrate independent evaluator scorecards.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Button
            variant="secondary"
            size="md"
            icon={<RotateCcw size={14} />}
            onClick={handleResetSeed}
          >
            Reset Demo Data
          </Button>

          <Button
            variant="primary"
            size="md"
            icon={<Plus size={15} />}
            onClick={() => setIsWizardOpen(true)}
          >
            Schedule Interview
          </Button>
        </div>
      </div>

      {/* Summary Metrics Bar */}
      <div className="interviews-metrics-grid">
        <div className="metric-stat-card">
          <div className="metric-icon-box purple">
            <Calendar size={20} />
          </div>
          <div className="metric-info-col">
            <span className="metric-num-val">{metrics.totalInterviews}</span>
            <span className="metric-label-text">Total Interviews</span>
          </div>
        </div>

        <div className="metric-stat-card">
          <div className="metric-icon-box blue">
            <Clock size={20} />
          </div>
          <div className="metric-info-col">
            <span className="metric-num-val">{metrics.upcomingInterviews}</span>
            <span className="metric-label-text">Upcoming Scheduled</span>
          </div>
        </div>

        <div className="metric-stat-card">
          <div className="metric-icon-box green">
            <CheckCircle2 size={20} />
          </div>
          <div className="metric-info-col">
            <span className="metric-num-val">{metrics.completedInterviews}</span>
            <span className="metric-label-text">Completed Rounds</span>
          </div>
        </div>

        <div className="metric-stat-card">
          <div className="metric-icon-box amber">
            <FileText size={20} />
          </div>
          <div className="metric-info-col">
            <span className="metric-num-val">{metrics.pendingScorecards}</span>
            <span className="metric-label-text">Pending Scorecards</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs and Dropdown Bar */}
      <div className="interview-filters-bar">
        {/* Left: View Tabs */}
        <div className="interview-tabs-left">
          <button
            type="button"
            className={`interview-tab-btn ${activeTab === 'all' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            All ({interviews.length})
          </button>
          <button
            type="button"
            className={`interview-tab-btn ${activeTab === 'upcoming' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            Upcoming ({metrics.upcomingInterviews})
          </button>
          <button
            type="button"
            className={`interview-tab-btn ${activeTab === 'in_progress' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('in_progress')}
          >
            In Progress ({metrics.inProgressInterviews})
          </button>
          <button
            type="button"
            className={`interview-tab-btn ${activeTab === 'completed' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('completed')}
          >
            Completed ({metrics.completedInterviews})
          </button>
          <button
            type="button"
            className={`interview-tab-btn ${activeTab === 'cancelled' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('cancelled')}
          >
            Cancelled ({interviews.filter((i) => i.status === 'Cancelled').length})
          </button>
        </div>

        {/* Right: Search & Filters */}
        <div className="interview-filters-right">
          <div className="candidate-search-input" style={{ width: '220px' }}>
            <Search size={14} className="candidate-search-icon" />
            <input
              type="text"
              placeholder="Search candidate or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            value={selectedPosId}
            onChange={(e) => setSelectedPosId(e.target.value)}
          >
            <option value="All">All Positions</option>
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={selectedRound}
            onChange={(e) => setSelectedRound(e.target.value)}
          >
            <option value="All">All Rounds</option>
            <option value="Screening">Screening</option>
            <option value="Technical Interview">Technical Interview</option>
            <option value="System Design">System Design</option>
            <option value="Managerial Interview">Managerial Interview</option>
            <option value="Cultural and Collaboration Discussion">Cultural / Collab</option>
            <option value="Final Interview">Final Interview</option>
          </select>

          <select
            className="filter-select"
            value={selectedInterviewerId}
            onChange={(e) => setSelectedInterviewerId(e.target.value)}
          >
            <option value="All">All Evaluators</option>
            {DEMO_INTERVIEWERS.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interview List Cards */}
      {filteredInterviews.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredInterviews.map((inv) => (
            <InterviewCard
              key={inv.id}
              interview={inv}
              onRefresh={loadData}
              onCancel={handleCancelInterview}
              onComplete={handleCompleteInterview}
            />
          ))}
        </div>
      ) : (
        <div className="card" style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
          <Calendar size={40} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: '0 0 6px' }}>
            No Interviews Found
          </h3>
          <p style={{ color: '#64748b', fontSize: '13.5px', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
            No interview records match the selected filters or search criteria.
          </p>
          <Button
            variant="primary"
            size="md"
            icon={<Plus size={15} />}
            onClick={() => setIsWizardOpen(true)}
          >
            Schedule New Interview
          </Button>
        </div>
      )}

      {/* Creation Wizard */}
      <InterviewCreationWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onInterviewCreated={loadData}
      />
    </div>
  );
};

export default InterviewsPage;
