import React from 'react';
import { Lock } from 'lucide-react';

/**
 * Phase 0 containment: replaces the whole candidate self-service portal.
 *
 * The previous portal looked invitations up by a guessable ID in browser storage and sat outside
 * authentication, so it cannot be offered safely. It stays off until Phase 4 introduces
 * server-issued, hashed, expiring invitation tokens.
 *
 * This page deliberately reads NO route parameter, hiring service or browser storage, and gives
 * the same response for every link, so it reveals nothing about any invitation.
 */
export const CandidatePortalUnavailablePage: React.FC = () => (
  <div className="page-container" style={{ maxWidth: 560, margin: '4rem auto', padding: '0 1rem' }}>
    <div className="placeholder-card" role="status">
      <div className="placeholder-icon" aria-hidden="true">
        <Lock size={24} />
      </div>
      <h1 className="card-title">The candidate portal is currently unavailable</h1>
      <p className="page-subtitle">
        Candidate links are temporarily disabled. Please contact the organization that invited you.
      </p>
    </div>
  </div>
);
