import { Router, type RequestHandler } from 'express';
import { validate } from '../../middleware/validate.js';
import { createProfileController } from './profile.controller.js';
import { updateProfileSchemas } from './profile.schemas.js';
import type { ProfileService } from './profile.service.js';

/** Both routes require authentication, applied per route (never as a blanket `router.use`). */
export function createProfileRouter(service: ProfileService, authenticate: RequestHandler): Router {
  const router = Router();
  const controller = createProfileController(service);

  router.get('/profile/me', authenticate, controller.getMe);
  router.patch('/profile/me', authenticate, validate(updateProfileSchemas), controller.updateMe);

  return router;
}
