import { Router, type RequestHandler } from 'express';
import { validate } from '../../middleware/validate.js';
import { createOrganizationController } from './organization.controller.js';
import { createOrganizationSchemas, organizationIdSchemas } from './organization.schemas.js';
import type { OrganizationService } from './organization.service.js';

/** Every route requires authentication, applied per route (never as a blanket `router.use`). */
export function createOrganizationRouter(
  service: OrganizationService,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  const controller = createOrganizationController(service);

  router.get('/organizations', authenticate, controller.list);
  router.post(
    '/organizations',
    authenticate,
    validate(createOrganizationSchemas),
    controller.create,
  );
  router.get(
    '/organizations/:organizationId',
    authenticate,
    validate(organizationIdSchemas),
    controller.get,
  );
  router.get(
    '/organizations/:organizationId/members',
    authenticate,
    validate(organizationIdSchemas),
    controller.listMembers,
  );

  return router;
}
