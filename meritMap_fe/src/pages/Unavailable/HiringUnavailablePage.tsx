import React from 'react';
import { Lock } from 'lucide-react';

export const HIRING_UNAVAILABLE_MESSAGE = 'Unavailable until backend integration is ready';

interface HiringUnavailablePageProps {
  /** The area's name, e.g. "Positions". */
  readonly title: string;
}

/**
 * Phase 0 containment screen shown in place of every hiring screen.
 *
 * It reads nothing: no hiring service, no browser storage and no route parameter. The legacy
 * demo hiring screens are unreachable while hiring data has no organization-scoped backend.
 */
export const HiringUnavailablePage: React.FC<HiringUnavailablePageProps> = ({ title }) => (
  <div className="page-container">
    <div className="page-header-banner">
      <div>
        <h1 className="page-title">{title}</h1>
      </div>
    </div>

    <div className="placeholder-card" role="status">
      <div className="placeholder-icon" aria-hidden="true">
        <Lock size={24} />
      </div>
      <h2 className="card-title">{HIRING_UNAVAILABLE_MESSAGE}</h2>
      <p className="page-subtitle">
        This area is turned off while hiring data moves to secure, organization-scoped storage.
        No hiring records are shown until then.
      </p>
    </div>
  </div>
);
