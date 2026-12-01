import { z } from 'zod';
import type { UserClientFactory } from '../../services/supabase/userClient.js';
import { mapDbError } from '../../services/supabase/dbErrors.js';
import { parseRows } from '../../services/supabase/rows.js';
import type { AuthContext } from '../auth/auth.types.js';
import type { Profile, ProfilePatch } from './profile.types.js';

/** Persistence port. Every method acts as the verified caller; nothing takes a user id. */
export interface ProfileRepository {
  find(auth: AuthContext): Promise<Profile | null>;
  /** Idempotent: creates the caller's own empty profile if (and only if) it is missing. */
  ensure(auth: AuthContext): Promise<void>;
  update(auth: AuthContext, patch: ProfilePatch): Promise<Profile | null>;
}

const rowSchema = z.object({
  id: z.uuid(),
  full_name: z.string().nullable(),
  avatar_url: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
const COLUMNS = 'id, full_name, avatar_url, created_at, updated_at';

function toProfile(row: z.output<typeof rowSchema>, auth: AuthContext): Profile {
  return {
    id: row.id,
    email: auth.email,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Supabase implementation. Every query runs through the USER-scoped client, so RLS restricts it
 * to the caller's own row. The `eq('id', ...)` filters are for clarity and efficiency; they are
 * not the security boundary (the database policy is).
 */
export function createSupabaseProfileRepository(userClients: UserClientFactory): ProfileRepository {
  return {
    async find(auth) {
      const { data, error } = await userClients(auth.accessToken)
        .from('profiles')
        .select(COLUMNS)
        .eq('id', auth.userId)
        .maybeSingle();
      if (error) throw mapDbError(error, 'profiles.find');
      return data === null ? null : toProfile(parseRows(rowSchema, data, 'profiles.find'), auth);
    },

    async ensure(auth) {
      const { error } = await userClients(auth.accessToken)
        .from('profiles')
        .upsert({ id: auth.userId }, { onConflict: 'id', ignoreDuplicates: true });
      if (error) throw mapDbError(error, 'profiles.ensure');
    },

    async update(auth, patch) {
      const changes: Record<string, string | null> = {};
      if (patch.fullName !== undefined) changes.full_name = patch.fullName;
      if (patch.avatarUrl !== undefined) changes.avatar_url = patch.avatarUrl;

      const { data, error } = await userClients(auth.accessToken)
        .from('profiles')
        .update(changes)
        .eq('id', auth.userId)
        .select(COLUMNS)
        .maybeSingle();
      if (error) throw mapDbError(error, 'profiles.update');
      return data === null ? null : toProfile(parseRows(rowSchema, data, 'profiles.update'), auth);
    },
  };
}
