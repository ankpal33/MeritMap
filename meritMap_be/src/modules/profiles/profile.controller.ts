import type { RequestHandler } from 'express';
import { getValidated } from '../../middleware/validate.js';
import { requireAuth } from '../auth/auth.types.js';
import type { updateProfileSchemas } from './profile.schemas.js';
import type { ProfileService } from './profile.service.js';

export function createProfileController(service: ProfileService): {
  getMe: RequestHandler;
  updateMe: RequestHandler;
} {
  return {
    getMe: (req, res, next) => {
      service
        .getMe(requireAuth(req))
        .then((profile) => res.status(200).json({ data: profile }), next);
    },
    updateMe: (req, res, next) => {
      const { body } = getValidated<typeof updateProfileSchemas>(res);
      service
        .updateMe(requireAuth(req), body)
        .then((profile) => res.status(200).json({ data: profile }), next);
    },
  };
}
