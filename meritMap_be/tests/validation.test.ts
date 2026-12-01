import { Router } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { getValidated, validate } from '../src/middleware/validate.js';
import { buildTestApp } from './helpers.js';

const paramsSchema = z.object({ id: z.string().regex(/^[a-z0-9-]{3,20}$/) }).strict();

const querySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).default(1),
    sort: z.enum(['asc', 'desc']).default('asc'),
  })
  .strict();

const bodySchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(50),
    email: z.email('Enter a valid email address'),
    age: z.number().int().min(18).max(120).optional(),
  })
  .strict();

const schemas = { params: paramsSchema, query: querySchema, body: bodySchema };

function fixtureRouter(): Router {
  const router = Router();

  router.post('/fixtures/:id', validate(schemas), (_req, res) => {
    const { params, query, body } = getValidated<typeof schemas>(res);
    res.status(200).json({ ok: true, params, query, body });
  });

  router.get('/fixtures-query', validate({ query: querySchema }), (_req, res) => {
    const { query } = getValidated<{ query: typeof querySchema }>(res);
    res.status(200).json({ query });
  });

  return router;
}

interface ValidationBody {
  error: {
    code: string;
    message: string;
    requestId: string;
    details: { fields: { location: string; path: string; message: string }[] };
  };
}

const valid = { name: 'Ada Lovelace', email: 'ada@example.com' };

describe('validate middleware', () => {
  it('passes valid params, query and body through, applying defaults and coercion', async () => {
    const { app } = buildTestApp({ routers: [fixtureRouter()] });

    const response = await request(app).post('/api/v1/fixtures/abc-123?page=3').send(valid);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ok: true,
      params: { id: 'abc-123' },
      query: { page: 3, sort: 'asc' },
      body: valid,
    });
  });

  it('returns 400 with a structured error for invalid input', async () => {
    const { app } = buildTestApp({ routers: [fixtureRouter()] });

    const response = await request(app)
      .post('/api/v1/fixtures/abc-123')
      .send({ name: 'A', email: 'not-an-email' });

    const body = response.body as ValidationBody;
    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.message).toBe('Request validation failed.');
    expect(body.error.requestId).toBe(response.headers['x-request-id']);
    expect(body.error.details.fields).toEqual(
      expect.arrayContaining([
        { location: 'body', path: 'name', message: 'Name must be at least 2 characters' },
        { location: 'body', path: 'email', message: 'Enter a valid email address' },
      ]),
    );
  });

  it('reports errors from params, query and body together, tagged by location', async () => {
    const { app } = buildTestApp({ routers: [fixtureRouter()] });

    const response = await request(app)
      .post('/api/v1/fixtures/BAD_ID?page=0&sort=sideways')
      .send({});

    const body = response.body as ValidationBody;
    expect(response.status).toBe(400);
    const locations = new Set(body.error.details.fields.map((field) => field.location));
    expect(locations).toEqual(new Set(['params', 'query', 'body']));
  });

  it('rejects unknown fields on strict schemas without echoing the submitted key names', async () => {
    const { app } = buildTestApp({ routers: [fixtureRouter()] });

    const response = await request(app)
      .post('/api/v1/fixtures/abc-123')
      .send({ ...valid, isAdmin: true, __proto__x: 'y' });

    const body = response.body as ValidationBody;
    expect(response.status).toBe(400);
    const unknown = body.error.details.fields.filter(
      (field) => field.message === 'Unknown fields are not allowed.',
    );
    expect(unknown).toEqual([
      { location: 'body', path: '', message: 'Unknown fields are not allowed.' },
    ]);
    expect(response.text).not.toContain('isAdmin');
    expect(response.text).not.toContain('__proto__x');
  });

  it('rejects wrong types and out-of-range values', async () => {
    const { app } = buildTestApp({ routers: [fixtureRouter()] });

    const response = await request(app)
      .post('/api/v1/fixtures/abc-123')
      .send({ ...valid, age: '30' });
    const tooYoung = await request(app)
      .post('/api/v1/fixtures/abc-123')
      .send({ ...valid, age: 5 });

    expect(response.status).toBe(400);
    expect(tooYoung.status).toBe(400);
  });

  it('rejects a missing body (undefined) rather than crashing', async () => {
    const { app } = buildTestApp({ routers: [fixtureRouter()] });

    const response = await request(app).post('/api/v1/fixtures/abc-123');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('works for query-only validation and rejects bad query values', async () => {
    const { app } = buildTestApp({ routers: [fixtureRouter()] });

    const ok = await request(app).get('/api/v1/fixtures-query?sort=desc');
    const bad = await request(app).get('/api/v1/fixtures-query?page=abc');

    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ query: { page: 1, sort: 'desc' } });
    expect(bad.status).toBe(400);
  });

  it('does not leak submitted values, regex patterns, stack traces or schema internals', async () => {
    const { app } = buildTestApp({ routers: [fixtureRouter()] });

    const response = await request(app)
      .post('/api/v1/fixtures/BAD_ID_SUBMITTED_VALUE')
      .send({ name: 'x', email: 'SUBMITTED_SECRET_EMAIL', isAdmin: 'SUBMITTED_SECRET_FLAG' });

    const text = response.text;
    expect(response.status).toBe(400);
    for (const leaked of [
      'SUBMITTED_SECRET_EMAIL',
      'SUBMITTED_SECRET_FLAG',
      'BAD_ID_SUBMITTED_VALUE',
      'isAdmin',
      '^[a-z0-9-]',
      'ZodError',
      'zod',
      'stack',
      'node_modules',
      '"input"',
      '"expected"',
      '"received"',
      '"pattern"',
    ]) {
      expect(text, leaked).not.toContain(leaked);
    }
  });

  it('caps the number of reported field errors', async () => {
    const manyFieldsSchema = z.object(
      Object.fromEntries(
        Array.from({ length: 40 }, (_, index) => [`f${String(index)}`, z.string()]),
      ),
    );
    const router = Router();
    router.post('/many', validate({ body: manyFieldsSchema }), (_req, res) => {
      res.json({ ok: true });
    });
    const { app } = buildTestApp({ routers: [router] });

    const response = await request(app).post('/api/v1/many').send({});

    const body = response.body as ValidationBody;
    expect(response.status).toBe(400);
    expect(body.error.details.fields.length).toBeLessThanOrEqual(20);
  });

  it('does not run the handler when validation fails', async () => {
    let handlerCalls = 0;
    const router = Router();
    router.post('/guarded', validate({ body: bodySchema }), (_req, res) => {
      handlerCalls += 1;
      res.json({ ok: true });
    });
    const { app } = buildTestApp({ routers: [router] });

    await request(app).post('/api/v1/guarded').send({ name: 'x' }).expect(400);

    expect(handlerCalls).toBe(0);
  });

  it('getValidated throws a clear programmer error when validate() was not used', async () => {
    const router = Router();
    router.get('/unguarded', (_req, res) => {
      getValidated<{ query: typeof querySchema }>(res);
      res.json({ ok: true });
    });
    const { app } = buildTestApp({ routers: [router] });

    const response = await request(app).get('/api/v1/unguarded');

    expect(response.status).toBe(500);
    expect(response.body).toMatchObject({ error: { code: 'INTERNAL_ERROR' } });
    expect(response.text).not.toContain('validate()');
  });
});
