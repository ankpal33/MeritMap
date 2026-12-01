import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Users, Clock, Eye, Sparkles } from 'lucide-react';
import { positionsService } from '../../services/positionsService';
import { Badge } from '../common/Badge';
import { Position, PositionStatus } from '../../types';

export const RecentPositionsTable: React.FC = () => {
  const navigate = useNavigate();
  const [positions, setPositions] = useState<Position[]>([]);

  useEffect(() => {
    const list = positionsService.getPositions();
    setPositions(list);
  }, []);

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
      case 'Final Interviews':
        return <Badge variant="purple" dot>{status}</Badge>;
      case 'Reviewing':
        return <Badge variant="info" dot>{status}</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-group">
          <h3 className="card-title">Recent Positions</h3>
          <p className="card-subtitle">Open requisitions and active candidate evaluation tracks</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <NavLink to="/positions" className="btn btn-secondary btn-sm">
            <span>View All ({positions.length})</span>
            <ArrowUpRight size={14} />
          </NavLink>
        </div>
      </div>

      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Position</th>
              <th>Department</th>
              <th>Candidates</th>
              <th>Interviewing</th>
              <th>Status</th>
              <th>Last Updated</th>
            </tr>
          </thead>
          <tbody>
            {positions.slice(0, 5).map((pos) => (
              <tr
                key={pos.id}
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/positions/${pos.id}`)}
              >
                <td>
                  <div className="position-title-cell">
                    <span className="position-name">{pos.title}</span>
                    <div className="position-meta-line">
                      <span>{pos.location}</span>
                      <span>•</span>
                      <span>{pos.experienceLevel || `${pos.minExperience}-${pos.maxExperience} yrs`}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span style={{ fontWeight: 500, color: '#334155' }}>
                    {pos.department}
                  </span>
                </td>
                <td>
                  <div className="candidate-count-pill">
                    <Users size={14} color="#6366f1" />
                    <span>{pos.candidatesCount}</span>
                  </div>
                </td>
                <td>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600, color: '#0f172a' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#38bdf8' }} />
                    <span>{pos.interviewingCount} in loop</span>
                  </div>
                </td>
                <td>
                  {getStatusBadge(pos.status)}
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#64748b' }}>
                    <Clock size={13} />
                    <span>{pos.lastUpdated || 'Recent'}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
