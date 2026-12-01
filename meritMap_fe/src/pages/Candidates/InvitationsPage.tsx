import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Copy,
  Check,
  ExternalLink,
  Plus,
  RefreshCw,
  XCircle,
  Clock,
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { CandidateInvitation, Position, Candidate } from '../../types';
import { candidateInvitationService } from '../../services/portal/candidateInvitationService';
import { positionsService } from '../../services/positionsService';
import { candidatesService } from '../../services/candidatesService';
import { Button } from '../../components/common/Button';
import { InviteCandidateModal } from '../../components/portal/InviteCandidateModal';

export const InvitationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [invitations, setInvitations] = useState<CandidateInvitation[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPosId, setSelectedPosId] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadData = () => {
    setInvitations(candidateInvitationService.getInvitations());
    setPositions(positionsService.getPositions());
    setCandidates(candidatesService.getCandidates());
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleCopyLink = (inv: CandidateInvitation) => {
    const fullUrl = `${window.location.origin}${inv.portalUrl}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId(null), 2000);
    showToast('Candidate portal link copied to clipboard.');
  };

  const handleResend = (id: string) => {
    candidateInvitationService.resendInvitation(id);
    loadData();
    showToast('Invitation link renewed with fresh 30-day expiry.');
  };

  const handleRevoke = (id: string) => {
    candidateInvitationService.revokeInvitation(id);
    loadData();
    showToast('Invitation link revoked.');
  };

  const filteredInvitations = invitations.filter((inv) => {
    const matchesSearch =
      !searchQuery ||
      inv.candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.candidateEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.positionTitle.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPos = selectedPosId === 'All' || inv.positionId === selectedPosId;
    const matchesStatus = selectedStatus === 'All' || inv.status.toLowerCase() === selectedStatus.toLowerCase();

    return matchesSearch && matchesPos && matchesStatus;
  });

  return (
    <div className="page-container">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="page-toast-notification">
          <CheckCircle2 size={16} color="#10b981" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="page-header-banner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h1 className="page-title">Candidate Invitations</h1>
            <span className="eval-ai-badge">Portal Management</span>
          </div>
          <p className="page-subtitle">
            Manage candidate self-service portal links, invitations, and submission statuses.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Button
            variant="primary"
            icon={<Plus size={15} />}
            onClick={() => setIsInviteModalOpen(true)}
          >
            Create Invitation
          </Button>
        </div>
      </div>

      {/* Privacy Notice Card */}
      <div className="portal-privacy-guarantee-card" style={{ marginBottom: '1.25rem' }}>
        <Lock size={16} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div style={{ fontSize: '12px', color: '#065f46', lineHeight: 1.45 }}>
          <strong>Privacy Safeguard Architecture:</strong> Candidates invited through this portal have the option to upload a CV or build their profile manually. Uploaded documents are processed in-memory and permanently discarded upon structured extraction.
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="candidate-filters-bar" style={{ marginBottom: '1.25rem' }}>
        <div className="candidate-filters-left">
          <div className="candidate-search-input">
            <Search size={14} className="candidate-search-icon" />
            <input
              type="text"
              placeholder="Search candidate name, email, or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="candidate-filters-right">
          <select
            className="candidate-filter-select"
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
            className="candidate-filter-select"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Invited">Invited</option>
            <option value="Viewed">Viewed</option>
            <option value="In Progress">In Progress</option>
            <option value="Submitted">Submitted</option>
            <option value="Revoked">Revoked</option>
          </select>
        </div>
      </div>

      {/* Invitations Table */}
      <div className="candidate-table-container">
        <table className="candidate-table">
          <thead>
            <tr>
              <th>Candidate</th>
              <th>Target Position</th>
              <th>Status</th>
              <th>Invited Date</th>
              <th>Expires</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredInvitations.length > 0 ? (
              filteredInvitations.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <strong style={{ fontSize: '13.5px', color: '#0f172a' }}>{inv.candidateName}</strong>
                      <span style={{ fontSize: '11.5px', color: '#64748b' }}>{inv.candidateEmail}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 600, color: '#334155' }}>{inv.positionTitle}</span>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>{inv.positionDepartment}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`invite-status-pill status-${inv.status.toLowerCase().replace(/\s+/g, '-')}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '12.5px', color: '#475569' }}>
                      {new Date(inv.invitedAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        title="Copy candidate portal URL"
                        onClick={() => handleCopyLink(inv)}
                      >
                        {copiedId === inv.id ? <Check size={12} color="#10b981" /> : <Copy size={12} />}
                        <span>{copiedId === inv.id ? 'Copied' : 'Link'}</span>
                      </button>

                      <a
                        href={inv.portalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        title="Open candidate portal in Demo Mode"
                      >
                        <ExternalLink size={12} />
                        <span>Demo</span>
                      </a>

                      {inv.status !== 'Revoked' ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.25rem 0.4rem' }}
                          title="Revoke link"
                          onClick={() => handleRevoke(inv.id)}
                        >
                          <XCircle size={12} color="#94a3b8" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.25rem 0.4rem' }}
                          title="Resend invitation"
                          onClick={() => handleResend(inv.id)}
                        >
                          <RefreshCw size={12} color="#6366f1" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>
                  <p style={{ color: '#64748b', fontSize: '13px' }}>No invitations match your current filters.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Invite Candidate Modal */}
      {candidates[0] && (
        <InviteCandidateModal
          isOpen={isInviteModalOpen}
          candidate={candidates[0]}
          positions={positions}
          onClose={() => setIsInviteModalOpen(false)}
          onInvitationCreated={() => {
            setIsInviteModalOpen(false);
            loadData();
            showToast('Invitation created.');
          }}
        />
      )}
    </div>
  );
};
