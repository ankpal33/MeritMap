import React from 'react';
import { Search, Filter, RotateCcw } from 'lucide-react';
import { Position, ApplicationStatus } from '../../types';

interface CandidateFiltersProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedPositionId: string;
  onPositionChange: (posId: string) => void;
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  selectedExpRange: string;
  onExpRangeChange: (range: string) => void;
  positions: Position[];
  onResetFilters: () => void;
}

const APPLICATION_STATUSES: Array<'All' | ApplicationStatus> = [
  'All',
  'New',
  'CV Review',
  'Shortlisted',
  'Interviewing',
  'Decision Pending',
  'Selected',
  'Rejected',
  'Withdrawn'
];

export const CandidateFilters: React.FC<CandidateFiltersProps> = ({
  searchQuery,
  onSearchChange,
  selectedPositionId,
  onPositionChange,
  selectedStatus,
  onStatusChange,
  selectedExpRange,
  onExpRangeChange,
  positions,
  onResetFilters
}) => {
  const isFiltered =
    Boolean(searchQuery) ||
    selectedPositionId !== 'All' ||
    selectedStatus !== 'All' ||
    selectedExpRange !== 'All';

  return (
    <div className="card candidate-filters-bar">
      <div className="candidate-filters-row">
        {/* Search */}
        <div className="filter-search-input-box">
          <Search size={15} className="filter-search-icon" />
          <input
            type="text"
            placeholder="Search candidate name, email, or skills..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="header-search-input"
            style={{ width: '100%', height: '36px', paddingLeft: '32px' }}
          />
        </div>

        {/* Position Select */}
        <div className="filter-select-group">
          <label className="filter-select-label">Position:</label>
          <select
            value={selectedPositionId}
            onChange={(e) => onPositionChange(e.target.value)}
            className="form-select filter-select"
          >
            <option value="All">All Open Roles</option>
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        {/* Experience Select */}
        <div className="filter-select-group">
          <label className="filter-select-label">Experience:</label>
          <select
            value={selectedExpRange}
            onChange={(e) => onExpRangeChange(e.target.value)}
            className="form-select filter-select"
          >
            <option value="All">Any Experience</option>
            <option value="0-3">0 - 3 Years (Junior)</option>
            <option value="4-7">4 - 7 Years (Mid-Senior)</option>
            <option value="8-11">8 - 11 Years (Staff/Lead)</option>
            <option value="12+">12+ Years (Principal/Director)</option>
          </select>
        </div>

        {/* Reset Filters */}
        {isFiltered && (
          <button
            type="button"
            className="btn btn-subtle btn-sm"
            onClick={onResetFilters}
            style={{ color: '#ef4444', height: '36px' }}
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Horizontal Status Filter Tabs */}
      <div className="candidate-status-tabs-row">
        {APPLICATION_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => onStatusChange(status)}
            className={`btn btn-sm ${
              selectedStatus === status ? 'btn-primary' : 'btn-subtle'
            }`}
            style={{ fontSize: '12px', padding: '0.25rem 0.625rem' }}
          >
            {status}
          </button>
        ))}
      </div>
    </div>
  );
};
