import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

/**
 * REAL-SQL test harness (not a mock).
 *
 * Runs the project's actual migration files, unmodified, in an in-process PostgreSQL engine
 * (PGlite) and enforces RLS by switching to the `authenticated` / `anon` roles exactly as
 * PostgREST does. It is NOT Supabase: the pieces Supabase provides (roles, `auth.users`,
 * `auth.uid()`) are replaced by the minimal shim below. It therefore proves the behaviour of
 * OUR SQL (policies, grants, triggers, functions), not Supabase platform behaviour, and it is
 * not a substitute for running the migrations against a dedicated Supabase development project.
 */
const MIGRATIONS_DIR = join(import.meta.dirname, '..', '..', 'supabase', 'migrations');

/** Minimal stand-in for what Supabase provides before any migration runs. */
const SUPABASE_SHIM = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  -- Supabase grants new public objects to these roles by default; reproduce that so the
  -- migrations' explicit REVOKEs are what is actually being tested.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

export function migrationFiles(): string[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith('.sql'))
    .sort();
}

export function readMigration(name: string): string {
  return readFileSync(join(MIGRATIONS_DIR, name), 'utf8');
}

export async function createDatabase(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_SHIM);
  return db;
}

export async function migratedDatabase(): Promise<PGlite> {
  const db = await createDatabase();
  for (const file of migrationFiles()) {
    await db.exec(readMigration(file));
  }
  return db;
}

export type Actor = { readonly userId: string } | 'anon' | 'owner';

/**
 * Runs `work` with the database acting as `actor`:
 *  - `{ userId }`: role `authenticated`, `auth.uid()` = userId (a signed-in end user)
 *  - `'anon'`: role `anon` (a request with no valid user)
 *  - `'owner'`: the table owner / migration role (administrative, bypasses the shim's RLS)
 * The session is always reset afterwards so state cannot leak between assertions.
 */
export async function as<T>(db: PGlite, actor: Actor, work: () => Promise<T>): Promise<T> {
  if (actor === 'owner') {
    return work();
  }
  if (actor === 'anon') {
    await db.exec(`select set_config('request.jwt.claim.sub', '', false); set role anon;`);
  } else {
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [actor.userId]);
    await db.exec('set role authenticated;');
  }
  try {
    return await work();
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}

export async function addUser(db: PGlite, id: string, email: string): Promise<void> {
  await db.query('insert into auth.users (id, email) values ($1, $2)', [id, email]);
}

/** Returns the PostgreSQL error code (SQLSTATE) of a failing query, or undefined if it succeeds. */
export async function sqlState(work: () => Promise<unknown>): Promise<string | undefined> {
  try {
    await work();
    return undefined;
  } catch (error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : 'UNKNOWN';
  }
}

export const IDS = {
  alice: '11111111-1111-4111-8111-111111111111',
  bob: '22222222-2222-4222-8222-222222222222',
  carol: '33333333-3333-4333-8333-333333333333',
  dave: '44444444-4444-4444-8444-444444444444',
  erin: '55555555-5555-4555-8555-555555555555',
  mallory: '66666666-6666-4666-8666-666666666666',
} as const;
