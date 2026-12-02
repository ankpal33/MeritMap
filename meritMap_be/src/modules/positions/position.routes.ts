import { Router, type RequestHandler } from 'express';
import { validate } from '../../middleware/validate.js';
import { createPositionController } from './position.controller.js';
import {
  createPositionSchemas,
  listPositionsSchemas,
  getPositionSchemas,
  replaceCriteriaSchemas,
  updatePositionSchemas,
} from './position.schemas.js';
import type { PositionService } from './position.service.js';

export function createPositionRouter(
  service: PositionService,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  const controller = createPositionController(service);

  router.get(
    '/organizations/:organizationId/positions',
    authenticate,
    validate(listPositionsSchemas),
    controller.list,
  );

  router.post(
    '/organizations/:organizationId/positions',
    authenticate,
    validate(createPositionSchemas),
    controller.create,
  );

  router.get(
    '/organizations/:organizationId/positions/:positionId',
    authenticate,
    validate(getPositionSchemas),
    controller.get,
  );

  router.patch(
    '/organizations/:organizationId/positions/:positionId',
    authenticate,
    validate(updatePositionSchemas),
    controller.update,
  );

  router.put(
    '/organizations/:organizationId/positions/:positionId/criteria',
    authenticate,
    validate(replaceCriteriaSchemas),
    controller.replaceCriteria,
  );

  return router;
}
