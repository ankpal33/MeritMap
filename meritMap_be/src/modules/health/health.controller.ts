import type { RequestHandler } from 'express';
import type { HealthService } from './health.service.js';

export function createHealthController(service: HealthService): { getHealth: RequestHandler } {
  return {
    getHealth: (_req, res) => {
      res.status(200).json(service.getStatus());
    },
  };
}
