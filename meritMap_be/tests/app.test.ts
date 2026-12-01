import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createLogger } from '../src/config/logger.js';
import { createApiRateLimiter } from '../src/middleware/rateLimit.js';
import { buildTestApp, createLogCapture, requestIdOf, testConfig } from './helpers.js';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('GET /api/v1/health', () => {
  it('returns 200 with the documented response shape', async () => {
    const { app } = buildTestApp({ env: { NODE_ENV: 'development' } });

    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      status: 'ok',
      service: 'meritmap-api',
      environment: 'development',
      timestamp: expect.any(String) as string,
    });
    const body = response.body as { timestamp: string };
    expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
  });

  it('exposes only process health: no database, Supabase, secrets or paths', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/v1/health');
    const serialized = JSON.stringify(response.body).toLowerCase();

    expect(Object.keys(response.body as object).sort()).toEqual([
      'environment',
      'service',
      'status',
      'timestamp',
    ]);
    for (const forbidden of ['database', 'supabase', 'secret', 'key', '/users/', 'stack']) {
      expect(serialized).not.toContain(forbidden);
    }
  });
});

describe('unknown routes', () => {
  it('return a consistent JSON 404 with the request ID', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/v1/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Resource not found.',
        requestId: requestIdOf(response),
      },
    });
  });

  it('return 404 for paths outside the API prefix', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/anything');
    expect(response.status).toBe(404);
  });
});

describe('request ID', () => {
  it('is generated as a UUID and returned in X-Request-ID', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/v1/health');

    expect(response.headers['x-request-id']).toMatch(UUID_V4);
  });

  it('honours a valid incoming request ID', async () => {
    const { app } = buildTestApp();

    const response = await request(app)
      .get('/api/v1/health')
      .set('X-Request-ID', 'client-req_12345.abc');

    expect(response.headers['x-request-id']).toBe('client-req_12345.abc');
  });

  it.each([
    ['too short', 'abc'],
    ['too long', 'a'.repeat(65)],
    ['illegal characters', 'bad id with spaces!'],
    ['injection attempt', 'abc12345;<script>'],
  ])('replaces an invalid incoming request ID (%s)', async (_label, bad) => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/v1/health').set('X-Request-ID', bad);

    expect(response.headers['x-request-id']).toMatch(UUID_V4);
    expect(response.headers['x-request-id']).not.toBe(bad);
  });

  it('is present on error responses and matches the response body', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/nope');

    const body = response.body as { error: { requestId: string } };
    expect(body.error.requestId).toBe(response.headers['x-request-id']);
  });
});

describe('security headers and hardening', () => {
  it('sets Helmet headers and hides x-powered-by', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/v1/health');

    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['strict-transport-security']).toBeDefined();
    expect(response.headers['x-frame-options']).toBeDefined();
  });
});

describe('CORS allowlist', () => {
  const allowed = 'http://localhost:3000';

  it('allows a configured origin without enabling credentials', async () => {
    const { app } = buildTestApp({ env: { FRONTEND_ORIGINS: allowed } });

    const response = await request(app).get('/api/v1/health').set('Origin', allowed);

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(allowed);
    expect(response.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('rejects an origin that is not in the allowlist', async () => {
    const { app } = buildTestApp({ env: { FRONTEND_ORIGINS: allowed } });

    const response = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://evil.example.com');

    expect(response.status).toBe(403);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
    expect(response.body).toMatchObject({ error: { code: 'CORS_ORIGIN_NOT_ALLOWED' } });
  });

  it('requires an exact origin match (no prefix, scheme or port tricks)', async () => {
    const { app } = buildTestApp({ env: { FRONTEND_ORIGINS: allowed } });

    for (const origin of [
      'http://localhost:3000.evil.com',
      'https://localhost:3000',
      'http://localhost:3001',
      'http://localhost',
      'null',
    ]) {
      const response = await request(app).get('/api/v1/health').set('Origin', origin);
      expect(response.status, origin).toBe(403);
    }
  });

  it('answers an allowed preflight and rejects a disallowed one', async () => {
    const { app } = buildTestApp({ env: { FRONTEND_ORIGINS: allowed } });

    const ok = await request(app)
      .options('/api/v1/health')
      .set('Origin', allowed)
      .set('Access-Control-Request-Method', 'GET');
    expect(ok.status).toBe(204);
    expect(ok.headers['access-control-allow-origin']).toBe(allowed);

    const bad = await request(app)
      .options('/api/v1/health')
      .set('Origin', 'http://evil.example.com')
      .set('Access-Control-Request-Method', 'GET');
    expect(bad.status).toBe(403);
  });

  it('allows the Authorization header for the allowed origin, and never enables credentials', async () => {
    const { app } = buildTestApp({ env: { FRONTEND_ORIGINS: allowed } });

    const preflight = await request(app)
      .options('/api/v1/organizations')
      .set('Origin', allowed)
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe(allowed);
    expect(preflight.headers['access-control-allow-headers']).toMatch(/authorization/i);
    expect(preflight.headers['access-control-allow-credentials']).toBeUndefined();
    expect(preflight.headers['access-control-allow-origin']).not.toBe('*');
  });

  it('does not allow other request headers such as apikey or Cookie', async () => {
    const { app } = buildTestApp({ env: { FRONTEND_ORIGINS: allowed } });

    const preflight = await request(app)
      .options('/api/v1/organizations')
      .set('Origin', allowed)
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'authorization');

    const allowedHeaders = String(preflight.headers['access-control-allow-headers']).toLowerCase();
    expect(allowedHeaders).not.toMatch(/apikey|cookie/);
  });

  it('rejects a disallowed origin on an authenticated route before authentication runs', async () => {
    const { app } = buildTestApp({ env: { FRONTEND_ORIGINS: allowed } });

    const response = await request(app)
      .get('/api/v1/organizations')
      .set('Origin', 'http://evil.example.com')
      .set('Authorization', 'Bearer a.b.c');

    expect(response.status).toBe(403);
  });

  it('passes through requests that have no Origin header, without CORS headers', async () => {
    const { app } = buildTestApp();

    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('body handling', () => {
  it('returns a safe 400 for malformed JSON', async () => {
    const { app } = buildTestApp();

    const response = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken": ');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'MALFORMED_REQUEST' } });
    expect(JSON.stringify(response.body)).not.toContain('Unexpected');
  });

  it('returns a safe 413 when the body exceeds the limit', async () => {
    const { app } = buildTestApp();

    const response = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ blob: 'x'.repeat(200_000) }));

    expect(response.status).toBe(413);
    expect(response.body).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
  });
});

describe('rate limiting', () => {
  it('returns a consistent JSON 429 with standard headers once the limit is exceeded', async () => {
    const config = testConfig();
    const logger = createLogger(config, createLogCapture().stream);
    const app = createApp({
      config,
      logger,
      rateLimiter: createApiRateLimiter({ windowMs: 60_000, limit: 2 }),
    });

    await request(app).get('/api/v1/health').expect(200);
    const second = await request(app).get('/api/v1/health').expect(200);
    expect(second.headers.ratelimit).toBeDefined();
    expect(second.headers['ratelimit-policy']).toBeDefined();
    expect(second.headers['x-ratelimit-limit']).toBeUndefined();

    const limited = await request(app).get('/api/v1/health');

    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again later.',
        requestId: requestIdOf(limited),
      },
    });
  });
});

describe('HTTP logging', () => {
  it('logs method, route pattern, status, duration and request ID', async () => {
    const { app, logs } = buildTestApp();

    const response = await request(app).get('/api/v1/health');
    await new Promise((resolve) => setImmediate(resolve));

    const entry = logs.lines().find((line) => line.msg === 'request completed');
    expect(entry).toMatchObject({
      method: 'GET',
      route: '/api/v1/health',
      statusCode: 200,
      requestId: response.headers['x-request-id'],
    });
    expect(typeof entry?.durationMs).toBe('number');
  });

  it('never logs query strings, authorization, cookies or request bodies', async () => {
    const { app, logs } = buildTestApp();

    await request(app)
      .post('/api/v1/health?token=SUPER_SECRET_QUERY_TOKEN&password=hunter2')
      .set('Authorization', 'Bearer SUPER_SECRET_BEARER')
      .set('Cookie', 'session=SUPER_SECRET_COOKIE')
      .send({ password: 'SUPER_SECRET_BODY' });
    await new Promise((resolve) => setImmediate(resolve));

    const text = logs.text();
    expect(text).toContain('request completed');
    for (const secret of [
      'SUPER_SECRET_QUERY_TOKEN',
      'hunter2',
      'SUPER_SECRET_BEARER',
      'SUPER_SECRET_COOKIE',
      'SUPER_SECRET_BODY',
    ]) {
      expect(text).not.toContain(secret);
    }
  });

  it('redacts sensitive keys if an object containing them is ever logged', () => {
    const logs = createLogCapture();
    const logger = createLogger(testConfig(), logs.stream);

    logger.info(
      { headers: { authorization: 'Bearer LEAK', cookie: 'c=LEAK' }, user: { token: 'LEAK' } },
      'x',
    );

    expect(logs.text()).not.toContain('LEAK');
    expect(logs.text()).toContain('[REDACTED]');
  });

  it('logs 404s at warn level', async () => {
    const { app, logs } = buildTestApp();

    await request(app).get('/missing');
    await new Promise((resolve) => setImmediate(resolve));

    const levels = logs.lines().map((line) => line.level);
    expect(levels).toContain(40);
  });
});
