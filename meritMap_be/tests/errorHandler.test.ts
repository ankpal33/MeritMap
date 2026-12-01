import express, { Router } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { AppError } from '../src/utils/AppError.js';
import { buildTestApp, requestIdOf } from './helpers.js';

const INTERNAL_MARKERS = [
  'SECRET_DB_PASSWORD',
  'postgres://',
  'ECONNREFUSED',
  '/Users/',
  'node_modules',
  'at Object',
  'stack',
];

function throwingRouter(): Router {
  const router = Router();

  router.get('/boom/app-error', () => {
    throw new AppError({
      status: 409,
      code: 'CONFLICT_EXAMPLE',
      message: 'A safe public message.',
      details: { field: 'name' },
      cause: new Error('SECRET_DB_PASSWORD leaked via postgres://user:pw@host'),
    });
  });

  router.get('/boom/unexpected', () => {
    throw new Error(
      'SECRET_DB_PASSWORD ECONNREFUSED postgres://user:pw@host /Users/dev/node_modules/x',
    );
  });

  router.get('/boom/async', async () => {
    await Promise.resolve();
    throw new Error('SECRET_DB_PASSWORD async failure');
  });

  router.get('/boom/non-error', () => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw 'SECRET_DB_PASSWORD string thrown';
  });

  router.get('/boom/after-headers', (_req, res, next) => {
    res.status(200).write('partial');
    next(new Error('failure after headers sent SECRET_DB_PASSWORD'));
  });

  return router;
}

describe('central error handler', () => {
  it('serializes an AppError with its status, code, message and safe details', async () => {
    const { app } = buildTestApp({ routers: [throwingRouter()] });

    const response = await request(app).get('/api/v1/boom/app-error');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'CONFLICT_EXAMPLE',
        message: 'A safe public message.',
        requestId: requestIdOf(response),
        details: { field: 'name' },
      },
    });
  });

  it('never serializes the AppError cause or stack', async () => {
    const { app } = buildTestApp({ routers: [throwingRouter()] });

    const response = await request(app).get('/api/v1/boom/app-error');
    const text = response.text;

    for (const marker of INTERNAL_MARKERS) {
      expect(text).not.toContain(marker);
    }
    expect(response.body).not.toHaveProperty('error.cause');
    expect(response.body).not.toHaveProperty('error.stack');
  });

  it('turns an unexpected error into a generic 500', async () => {
    const { app } = buildTestApp({ routers: [throwingRouter()] });

    const response = await request(app).get('/api/v1/boom/unexpected');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred.',
        requestId: requestIdOf(response),
      },
    });
  });

  it('handles errors thrown from async handlers (Express 5) and non-Error throws', async () => {
    const { app } = buildTestApp({ routers: [throwingRouter()] });

    const asyncResponse = await request(app).get('/api/v1/boom/async');
    const nonErrorResponse = await request(app).get('/api/v1/boom/non-error');

    expect(asyncResponse.status).toBe(500);
    expect(nonErrorResponse.status).toBe(500);
    expect(asyncResponse.text).not.toContain('SECRET_DB_PASSWORD');
    expect(nonErrorResponse.text).not.toContain('SECRET_DB_PASSWORD');
  });

  it.each(['production', 'development', 'test'])(
    'does not expose internal details in the %s environment',
    async (nodeEnv) => {
      const { app } = buildTestApp({
        env: {
          NODE_ENV: nodeEnv,
          // Production requires Supabase settings; harmless placeholders for the other modes.
          SUPABASE_URL: 'https://abcdefghij.supabase.co',
          SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_AbCdEfGhIjKlMnOpQrStUvWx',
        },
        routers: [throwingRouter()],
      });

      const response = await request(app).get('/api/v1/boom/unexpected');

      expect(response.status).toBe(500);
      for (const marker of INTERNAL_MARKERS) {
        expect(response.text).not.toContain(marker);
      }
      expect(response.body).toEqual({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred.',
          requestId: requestIdOf(response),
        },
      });
    },
  );

  it('logs unexpected errors server-side, with the request ID, without leaking them to the client', async () => {
    const { app, logs } = buildTestApp({ routers: [throwingRouter()] });

    const response = await request(app).get('/api/v1/boom/unexpected');
    await new Promise((resolve) => setImmediate(resolve));

    const entry = logs.lines().find((line) => line.msg === 'request failed');
    expect(entry).toBeDefined();
    expect(entry).toMatchObject({
      level: 50,
      code: 'INTERNAL_ERROR',
      requestId: response.headers['x-request-id'],
    });
    expect(response.text).not.toContain('ECONNREFUSED');
  });

  it('does not send a second response when headers were already sent', async () => {
    const { app, logs } = buildTestApp({ routers: [throwingRouter()] });

    // The partial response is aborted by Express; the client sees a truncated stream, not JSON.
    const result = await request(app)
      .get('/api/v1/boom/after-headers')
      .buffer(true)
      .then(
        (response) => ({ ok: true as const, response }),
        (error: unknown) => ({ ok: false as const, error }),
      );
    await new Promise((resolve) => setImmediate(resolve));

    if (result.ok) {
      expect(result.response.text).not.toContain('"error"');
      expect(result.response.text).not.toContain('SECRET_DB_PASSWORD');
    }
    const logged = logs
      .lines()
      .find((line) => line.msg === 'error after response headers were sent');
    expect(logged).toBeDefined();
  });

  it('rejects an invalid AppError status at construction time', () => {
    expect(() => new AppError({ status: 200, code: 'X', message: 'm' })).toThrow(RangeError);
    expect(() => new AppError({ status: 700, code: 'X', message: 'm' })).toThrow(RangeError);
    expect(() => new AppError({ status: 404.5, code: 'X', message: 'm' })).toThrow(RangeError);
  });

  it('preserves the cause on the AppError instance for internal diagnostics only', () => {
    const cause = new Error('inner');
    const error = new AppError({ status: 500, code: 'X', message: 'm', cause });

    expect(error.cause).toBe(cause);
    expect(JSON.stringify(error)).not.toContain('inner');
  });
});

describe('a bare express app is not affected by module augmentation', () => {
  it('still builds', () => {
    expect(typeof express).toBe('function');
  });
});
