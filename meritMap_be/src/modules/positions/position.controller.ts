import type { RequestHandler } from 'express';
import { getValidated } from '../../middleware/validate.js';
import { requireAuth } from '../auth/auth.types.js';
import type {
  createPositionSchemas,
  listPositionsSchemas,
  getPositionSchemas,
  replaceCriteriaSchemas,
  updatePositionSchemas,
} from './position.schemas.js';
import type { PositionService } from './position.service.js';

export function createPositionController(service: PositionService): {
  list: RequestHandler;
  create: RequestHandler;
  get: RequestHandler;
  update: RequestHandler;
  replaceCriteria: RequestHandler;
} {
  return {
    list: (req, res, next) => {
      const { params } = getValidated<typeof listPositionsSchemas>(res);
      service
        .list(requireAuth(req), params.organizationId)
        .then((data) => res.status(200).json({ data }), next);
    },
    create: (req, res, next) => {
      const { params, body } = getValidated<typeof createPositionSchemas>(res);
      service
        .create(requireAuth(req), params.organizationId, body)
        .then((data) => res.status(201).json({ data }), next);
    },
    get: (req, res, next) => {
      const { params } = getValidated<typeof getPositionSchemas>(res);
      service
        .get(requireAuth(req), params.organizationId, params.positionId)
        .then((data) => res.status(200).json({ data }), next);
    },
    update: (req, res, next) => {
      const { params, body } = getValidated<typeof updatePositionSchemas>(res);
      service
        .update(
          requireAuth(req),
          params.organizationId,
          params.positionId,
          body.expectedVersion,
          body.patch,
        )
        .then((data) => res.status(200).json({ data }), next);
    },
    replaceCriteria: (req, res, next) => {
      const { params, body } = getValidated<typeof replaceCriteriaSchemas>(res);
      service
        .replaceCriteria(
          requireAuth(req),
          params.organizationId,
          params.positionId,
          body.expectedVersion,
          body.criteria,
        )
        .then((data) => res.status(200).json({ data }), next);
    },
  };
}
