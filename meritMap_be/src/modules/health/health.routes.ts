import { Router } from 'express';
import { createHealthController } from './health.controller.js';
import type { HealthService } from './health.service.js';

export function createHealthRouter(service: HealthService): Router {
  const router = Router();
  const controller = createHealthController(service);

  router.get('/health', controller.getHealth);

  return router;
}
