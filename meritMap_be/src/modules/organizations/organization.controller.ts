import type { RequestHandler } from 'express';
import { getValidated } from '../../middleware/validate.js';
import { requireAuth } from '../auth/auth.types.js';
import type { createOrganizationSchemas, organizationIdSchemas } from './organization.schemas.js';
import type { OrganizationService } from './organization.service.js';

export function createOrganizationController(service: OrganizationService): {
  list: RequestHandler;
  create: RequestHandler;
  get: RequestHandler;
  listMembers: RequestHandler;
} {
  return {
    list: (req, res, next) => {
      service.list(requireAuth(req)).then((data) => res.status(200).json({ data }), next);
    },
    create: (req, res, next) => {
      const { body } = getValidated<typeof createOrganizationSchemas>(res);
      service.create(requireAuth(req), body).then((data) => res.status(201).json({ data }), next);
    },
    get: (req, res, next) => {
      const { params } = getValidated<typeof organizationIdSchemas>(res);
      service
        .get(requireAuth(req), params.organizationId)
        .then((data) => res.status(200).json({ data }), next);
    },
    listMembers: (req, res, next) => {
      const { params } = getValidated<typeof organizationIdSchemas>(res);
      service
        .listMembers(requireAuth(req), params.organizationId)
        .then((data) => res.status(200).json({ data }), next);
    },
  };
}
