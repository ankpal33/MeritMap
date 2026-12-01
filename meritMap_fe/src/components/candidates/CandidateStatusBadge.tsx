import React from 'react';
import { Badge } from '../common/Badge';
import { ApplicationStatus, CVProcessingStatus, VerificationStatus } from '../../types';

export const CandidateStatusBadge: React.FC<{ status: ApplicationStatus }> = ({ status }) => {
  switch (status) {
    case 'New':
      return <Badge variant="info" dot>New</Badge>;
    case 'CV Review':
      return <Badge variant="purple" dot>CV Review</Badge>;
    case 'Shortlisted':
      return <Badge variant="purple" dot>Shortlisted</Badge>;
    case 'Interviewing':
      return <Badge variant="info" dot>Interviewing</Badge>;
    case 'Decision Pending':
      return <Badge variant="warning" dot>Decision Pending</Badge>;
    case 'Selected':
      return <Badge variant="success" dot>Selected</Badge>;
    case 'Rejected':
      return <Badge variant="danger" dot>Rejected</Badge>;
    case 'Withdrawn':
      return <Badge variant="neutral" dot>Withdrawn</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};

export const CVProcessingStatusBadge: React.FC<{ status: CVProcessingStatus }> = ({ status }) => {
  switch (status) {
    case 'Completed':
      return <Badge variant="success">Extracted</Badge>;
    case 'Processing':
      return <Badge variant="info">Parsing...</Badge>;
    case 'Pending':
      return <Badge variant="warning">Queued</Badge>;
    case 'Failed':
      return <Badge variant="danger">Parse Error</Badge>;
    case 'Manual':
      return <Badge variant="neutral">Manual Profile</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};

export const VerificationStatusBadge: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  switch (status) {
    case 'Verified':
      return <Badge variant="success">Verified Dossier</Badge>;
    case 'Needs Review':
      return <Badge variant="warning">Needs Recruiter Review</Badge>;
    case 'Unverified':
      return <Badge variant="neutral">Unverified Extract</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};
