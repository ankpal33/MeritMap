import { AppError } from '../../utils/AppError.js';
import type { AuthContext } from '../auth/auth.types.js';
import type { ProfileRepository } from './profile.repository.js';
import type { Profile, ProfilePatch } from './profile.types.js';

export interface ProfileService {
  getMe(auth: AuthContext): Promise<Profile>;
  updateMe(auth: AuthContext, patch: ProfilePatch): Promise<Profile>;
}

const notFound = (): AppError =>
  new AppError({ status: 404, code: 'PROFILE_NOT_FOUND', message: 'Profile not found.' });

export function createProfileService(repository: ProfileRepository): ProfileService {
  return {
    async getMe(auth) {
      const existing = await repository.find(auth);
      if (existing) return existing;
      // The signup trigger normally creates the row; this covers a user created before it existed.
      await repository.ensure(auth);
      const created = await repository.find(auth);
      if (!created) throw notFound();
      return created;
    },

    async updateMe(auth, patch) {
      const updated = await repository.update(auth, patch);
      if (updated) return updated;
      await repository.ensure(auth);
      const retried = await repository.update(auth, patch);
      if (!retried) throw notFound();
      return retried;
    },
  };
}
