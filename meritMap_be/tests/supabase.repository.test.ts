import { describe, expect, it } from 'vitest';
import { createSupabaseOrganizationRepository } from '../src/modules/organizations/organization.repository.js';
import { createSupabaseProfileRepository } from '../src/modules/profiles/profile.repository.js';
import { createAuthContext } from '../src/modules/auth/auth.types.js';
import { createUserClientFactory } from '../src/services/supabase/userClient.js';
import { mapDbError } from '../src/services/supabase/dbErrors.js';
import { AppError } from '../src/utils/AppError.js';
import { TEST_PUBLISHABLE_KEY, TEST_SUPABASE_URL } from './support/jwt.js';

/**
 * MOCKED transport: a fake `fetch` stands in for Supabase PostgREST. These tests prove WHAT THE
 * BACKEND SENDS (which key, which bearer, which endpoint, which payload) and how it maps
 * responses. They do not prove RLS; that is tested against real SQL in rls.integration.test.ts.
 */
const USER = '11111111-1111-4111-8111-111111111111';
const USER_JWT = 'header.payload.signature-user';
const ORG_ID = '99999999-9999-4999-8999-999999999999';

interface Captured {
  readonly method: string;
  readonly url: URL;
  readonly headers: Headers;
  readonly body: string;
}

function harness(respond: (request: Captured) => { status?: number; body: unknown }) {
  const captured: Captured[] = [];
  const impl: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const record: Captured = {
      method: request.method,
      url: new URL(request.url),
      headers: request.headers,
      body: await request.text(),
    };
    captured.push(record);
    const { status = 200, body } = respond(record);
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  };
  const userClients = createUserClientFactory(
    { url: TEST_SUPABASE_URL, publishableKey: TEST_PUBLISHABLE_KEY },
    { fetch: impl },
  );
  const auth = createAuthContext(
    { userId: USER, email: 'u@example.test', sessionId: undefined, expiresAt: 9_999_999_999 },
    USER_JWT,
  );
  return { captured, userClients, auth };
}

const orgRow = {
  id: ORG_ID,
  name: 'Acme',
  slug: 'acme',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('user-scoped client', () => {
  it('sends the PUBLISHABLE key as apikey and the USER JWT as the bearer, on every call', async () => {
    const { captured, userClients, auth } = harness(() => ({ body: [orgRow] }));
    const repo = createSupabaseOrganizationRepository(userClients);

    await repo.listVisible(auth);
    await repo.findVisible(auth, ORG_ID);

    expect(captured).toHaveLength(2);
    for (const request of captured) {
      expect(request.headers.get('apikey')).toBe(TEST_PUBLISHABLE_KEY);
      expect(request.headers.get('authorization')).toBe(`Bearer ${USER_JWT}`);
      expect(request.url.origin).toBe(TEST_SUPABASE_URL);
    }
  });

  it('never sends a service-role or secret credential, and never calls the Auth admin API', async () => {
    const { captured, userClients, auth } = harness(() => ({ body: [] }));
    const orgs = createSupabaseOrganizationRepository(userClients);
    const profiles = createSupabaseProfileRepository(userClients);
    await orgs.listVisible(auth);
    await profiles.find(auth).catch(() => undefined);

    for (const request of captured) {
      const sent = `${request.headers.get('apikey') ?? ''} ${request.headers.get('authorization') ?? ''}`;
      expect(sent).not.toMatch(/service_role|sb_secret_/i);
      expect(request.url.pathname.startsWith('/auth/v1/admin')).toBe(false);
      expect(request.url.pathname.startsWith('/rest/v1/')).toBe(true);
    }
  });

  it('does not share state between users: each call is bound to its own token', async () => {
    const { captured, userClients } = harness(() => ({ body: [] }));
    const repo = createSupabaseOrganizationRepository(userClients);
    const other = createAuthContext(
      { userId: ORG_ID, email: undefined, sessionId: undefined, expiresAt: 1 },
      'other.jwt.token',
    );
    const first = createAuthContext(
      { userId: USER, email: undefined, sessionId: undefined, expiresAt: 1 },
      'first.jwt.token',
    );

    await repo.listVisible(first);
    await repo.listVisible(other);

    expect(captured.map((r) => r.headers.get('authorization'))).toEqual([
      'Bearer first.jwt.token',
      'Bearer other.jwt.token',
    ]);
  });
});

describe('organization repository wire format', () => {
  it('creates an organization through the atomic RPC and sends NO user or owner id', async () => {
    const { captured, userClients, auth } = harness(() => ({ body: orgRow }));
    const repo = createSupabaseOrganizationRepository(userClients);

    const created = await repo.create(auth, { name: 'Acme', slug: 'acme' });

    expect(created).toEqual({
      id: ORG_ID,
      name: 'Acme',
      slug: 'acme',
      createdAt: orgRow.created_at,
      updatedAt: orgRow.updated_at,
    });
    expect(captured).toHaveLength(1);
    const [request] = captured;
    expect(request?.method).toBe('POST');
    expect(request?.url.pathname).toBe('/rest/v1/rpc/create_organization');
    expect(JSON.parse(request?.body ?? '{}')).toEqual({ p_name: 'Acme', p_slug: 'acme' });
    expect(request?.body).not.toContain(USER);
  });

  it('filters the caller’s own role by the verified user id and active status', async () => {
    const { captured, userClients, auth } = harness(() => ({
      body: [{ organization_id: ORG_ID, role: 'admin' }],
    }));
    const repo = createSupabaseOrganizationRepository(userClients);

    const roles = await repo.listOwnRoles(auth);

    expect(roles.get(ORG_ID)).toBe('admin');
    const query = captured[0]?.url.searchParams;
    expect(query?.get('user_id')).toBe(`eq.${USER}`);
    expect(query?.get('status')).toBe('eq.active');
  });

  it('selects only allowlisted membership columns (no email, no profile join)', async () => {
    const { captured, userClients, auth } = harness(() => ({ body: [] }));
    await createSupabaseOrganizationRepository(userClients).listMembers(auth, ORG_ID);
    expect(captured[0]?.url.searchParams.get('select')).toBe('id,user_id,role,status,created_at');
  });

  it('rejects an unexpected database response shape with a generic 500', async () => {
    const { userClients, auth } = harness(() => ({ body: [{ id: 'not-a-uuid', secret: 'leak' }] }));
    const error = await createSupabaseOrganizationRepository(userClients)
      .listVisible(auth)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
    });
    expect(JSON.stringify((error as AppError).details ?? {})).not.toContain('leak');
  });

  it('maps a PostgREST failure to a safe public error', async () => {
    const { userClients, auth } = harness(() => ({
      status: 409,
      body: {
        code: '23505',
        message: 'duplicate key value violates unique constraint "organizations_slug_key"',
        details: 'Key (slug)=(acme)',
      },
    }));
    const error = await createSupabaseOrganizationRepository(userClients)
      .create(auth, { name: 'Acme', slug: 'acme' })
      .catch((e: unknown) => e);
    expect(error).toMatchObject({
      status: 409,
      code: 'CONFLICT',
      message: 'The resource already exists.',
    });
    expect(JSON.stringify(error)).not.toMatch(/organizations_slug_key|Key \(slug\)/);
  });
});

describe('profile repository wire format', () => {
  it('updates only the caller’s row with only allowlisted columns', async () => {
    const { captured, userClients, auth } = harness(() => ({
      body: { id: USER, full_name: 'Alice', avatar_url: null, created_at: 't', updated_at: 't' },
    }));
    const repo = createSupabaseProfileRepository(userClients);

    const profile = await repo.update(auth, { fullName: 'Alice' });

    expect(profile).toMatchObject({ id: USER, fullName: 'Alice', email: 'u@example.test' });
    const [request] = captured;
    expect(request?.method).toBe('PATCH');
    expect(request?.url.searchParams.get('id')).toBe(`eq.${USER}`);
    expect(JSON.parse(request?.body ?? '{}')).toEqual({ full_name: 'Alice' });
  });

  it('creates a missing profile idempotently for the caller only', async () => {
    const { captured, userClients, auth } = harness(() => ({ body: [] }));
    await createSupabaseProfileRepository(userClients).ensure(auth);
    const [request] = captured;
    expect(request?.method).toBe('POST');
    expect(request?.url.searchParams.get('on_conflict')).toBe('id');
    expect(request?.headers.get('prefer')).toContain('resolution=ignore-duplicates');
    expect(JSON.parse(request?.body ?? '{}')).toEqual({ id: USER });
  });
});

describe('mapDbError', () => {
  it.each([
    ['23505', 409, 'CONFLICT'],
    ['22023', 400, 'VALIDATION_ERROR'],
    ['23514', 400, 'VALIDATION_ERROR'],
    ['28000', 401, 'UNAUTHENTICATED'],
    ['PGRST301', 401, 'UNAUTHENTICATED'],
    ['42501', 403, 'FORBIDDEN'],
    ['XX000', 500, 'INTERNAL_ERROR'],
    [undefined, 500, 'INTERNAL_ERROR'],
  ])('maps %s to %i %s with a fixed public message', (code, status, errorCode) => {
    const error = mapDbError(
      { code, message: 'secret internal text with SQL: select * from x' },
      'ctx',
    );
    expect(error).toMatchObject({ status, code: errorCode });
    expect(error.message).not.toMatch(/secret|select/i);
    expect(JSON.stringify(error.details ?? {})).not.toMatch(/secret|select/i);
  });
});
