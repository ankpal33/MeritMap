import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Users
} from 'lucide-react';
import { PositionPerformanceMetric } from '../../types';

interface PositionPerformanceTableProps {
  positions: PositionPerformanceMetric[];
}

export const PositionPerformanceTable: React.FC<PositionPerformanceTableProps> = ({
  positions
}) => {
  const navigate = useNavigate();

  return (
    <div className="analytics-table-container">
      <div className="analytics-table-header">
        <div>
          <h3>Position Hiring Velocity & Calibration Performance</h3>
          <p style={{ margin: 0, fontSize: 'var(--font-xs)', color: 'var(--color-slate-500)' }}>
            Real-time pipeline metrics and evidence health per role
          </p>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="analytics-table">
          <thead>
            <tr>
              <th>Role & Department</th>
              <th>Candidates</th>
              <th>Avg Score</th>
              <th>Pass-Through</th>
              <th>Interviews</th>
              <th>Evidence Gaps</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {positions.map((pos) => (
              <tr key={pos.positionId}>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 600, color: 'var(--color-slate-900)' }}>
                      {pos.title}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-slate-500)' }}>
                      {pos.department}
                    </span>
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Users size={13} color="#64748b" />
                    <span style={{ fontWeight: 600 }}>{pos.totalCandidates}</span>
                  </div>
                </td>
                <td>
                  <span
                    style={{
                      fontWeight: 700,
                      color:
                        pos.avgScore >= 80
                          ? '#16a34a'
                          : pos.avgScore >= 65
                          ? '#6366f1'
                          : '#d97706'
                    }}
                  >
                    {pos.avgScore}%
                  </span>
                </td>
                <td>
                  <span style={{ fontWeight: 600 }}>{pos.passThroughRate}%</span>
                </td>
                <td>
                  <span style={{ color: 'var(--color-slate-700)' }}>
                    {pos.activeInterviews} active
                  </span>
                </td>
                <td>
                  {pos.openEvidenceGaps > 0 ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '0.125rem 0.5rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: '#fffbeb',
                        color: '#b45309',
                        border: '1px solid #fde68a'
                      }}
                    >
                      <AlertTriangle size={11} />
                      {pos.openEvidenceGaps} gaps
                    </span>
                  ) : (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '0.125rem 0.5rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: '#f0fdf4',
                        color: '#16a34a'
                      }}
                    >
                      <CheckCircle2 size={11} />
                      Complete
                    </span>
                  )}
                </td>
                <td>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '0.125rem 0.5rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      textTransform: 'capitalize',
                      backgroundColor: pos.status === 'active' ? '#ecfdf5' : '#f1f5f9',
                      color: pos.status === 'active' ? '#047857' : '#475569'
                    }}
                  >
                    {pos.status}
                  </span>
                </td>
                <td>
                  <button
                    className="button button-outline button-sm"
                    onClick={() => navigate(`/positions/${pos.positionId}`)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '0.25rem 0.625rem', fontSize: '0.75rem' }}
                  >
                    <span>View Role</span>
                    <ChevronRight size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
