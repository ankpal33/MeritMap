import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, ArrowRight, Building2, MapPin, Calendar, Clock, MoreHorizontal } from 'lucide-react';
import { Candidate, ApplicationStatus } from '../../types';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { CandidateStatusBadge, CVProcessingStatusBadge } from './CandidateStatusBadge';

interface CandidateTableProps {
  candidates: Candidate[];
  onStatusChange?: (id: string, status: ApplicationStatus) => void;
  onMoveRole?: (candidate: Candidate) => void;
  onDeleteCandidate?: (candidate: Candidate) => void;
}

export const CandidateTable: React.FC<CandidateTableProps> = ({
  candidates,
  onStatusChange,
  onMoveRole,
  onDeleteCandidate
}) => {
  const navigate = useNavigate();

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Recent';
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
    <div className="card">
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Candidate</th>
              <th>Current Role & Company</th>
              <th>Experience</th>
              <th>Applied Position</th>
              <th>Key Skills Detected</th>
              <th>Status</th>
              <th>CV Extraction</th>
              <th>Date Added</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((c) => (
              <tr key={c.id}>
                {/* Candidate Avatar & Name */}
                <td>
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
                    onClick={() => navigate(`/candidates/${c.id}`)}
                  >
                    <Avatar src={c.avatar} name={c.fullName} size="md" />
                    <div>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{c.fullName}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>{c.email}</div>
                    </div>
                  </div>
                </td>

                {/* Current Role & Company */}
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontWeight: 500, color: '#1e293b' }}>{c.designation || 'Specialist'}</span>
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <Building2 size={12} />
                      {c.currentCompany || 'N/A'}
                    </span>
                  </div>
                </td>

                {/* Experience */}
                <td>
                  <span style={{ fontWeight: 600, color: '#0f172a', fontSize: '13px' }}>
                    {c.totalExperience} {c.totalExperience === 1 ? 'Year' : 'Years'}
                  </span>
                </td>

                {/* Applied Position */}
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontWeight: 600, color: '#4338ca', fontSize: '13px' }}>
                      {c.positionTitle || 'Assigned Role'}
                    </span>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                      {c.positionDepartment || 'General'}
                    </span>
                  </div>
                </td>

                {/* Key Skills */}
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', maxWidth: '240px' }}>
                    {(c.extractedProfile?.skills || []).slice(0, 3).map((sk) => (
                      <span key={sk.id || sk.name} className="skill-chip" style={{ fontSize: '10.5px', padding: '1px 5px' }}>
                        {sk.name}
                      </span>
                    ))}
                    {(c.extractedProfile?.skills?.length || 0) > 3 && (
                      <span style={{ fontSize: '11px', color: '#94a3b8', alignSelf: 'center' }}>
                        +{(c.extractedProfile?.skills?.length || 0) - 3}
                      </span>
                    )}
                  </div>
                </td>

                {/* Status */}
                <td>
                  <CandidateStatusBadge status={c.applicationStatus} />
                </td>

                {/* CV Extraction Status */}
                <td>
                  <CVProcessingStatusBadge status={c.cvProcessingStatus} />
                </td>

                {/* Date Added */}
                <td>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    {formatDate(c.createdAt)}
                  </span>
                </td>

                {/* Actions */}
                <td style={{ textAlign: 'right' }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Eye size={13} />}
                    onClick={() => navigate(`/candidates/${c.id}`)}
                  >
                    View
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
