export const ORGANIZATION_ROLES = ['owner', 'admin', 'recruiter', 'interviewer', 'viewer'] as const;
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

export const MEMBERSHIP_STATUSES = ['active', 'suspended'] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

export interface Organization {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** An organization plus the CALLER's role in it. */
export interface OrganizationWithRole extends Organization {
  readonly role: OrganizationRole;
}

/**
 * Allowlisted membership projection. It carries no email, profile, token or auth metadata:
 * profiles are private to their owner (RLS), so display names are intentionally not joined.
 */
export interface OrganizationMember {
  readonly id: string;
  readonly userId: string;
  readonly role: OrganizationRole;
  readonly status: MembershipStatus;
  readonly createdAt: string;
}
