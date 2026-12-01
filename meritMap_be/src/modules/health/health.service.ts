export interface HealthStatus {
  readonly status: 'ok';
  readonly service: 'meritmap-api';
  readonly environment: string;
  readonly timestamp: string;
}

export interface HealthService {
  getStatus(): HealthStatus;
}

/**
 * Application PROCESS health only.
 *
 * It reports that this process is running and able to answer requests. It does NOT check, and
 * must not be read as evidence of, database, Supabase or any other dependency health: none of
 * those are integrated yet. A separate readiness check will be added when dependencies exist.
 */
export function createHealthService(
  environment: string,
  now: () => Date = () => new Date(),
): HealthService {
  return {
    getStatus: () => ({
      status: 'ok',
      service: 'meritmap-api',
      environment,
      timestamp: now().toISOString(),
    }),
  };
}
