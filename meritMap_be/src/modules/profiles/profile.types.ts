export interface Profile {
  readonly id: string;
  /** From the verified token, not from the profile table (credentials are not duplicated). */
  readonly email: string | undefined;
  readonly fullName: string | null;
  readonly avatarUrl: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** Fields a user may change on their own profile. Nothing else is writable. */
export interface ProfilePatch {
  readonly fullName?: string | null | undefined;
  readonly avatarUrl?: string | null | undefined;
}
