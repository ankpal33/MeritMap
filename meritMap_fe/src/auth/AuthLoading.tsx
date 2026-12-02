import React from 'react';

/** Neutral placeholder shown while the initial session restoration is in flight. */
export const AuthLoading: React.FC = () => (
  <div className="auth-loading" role="status" aria-live="polite">
    Loading…
  </div>
);
