import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseConfig } from '../../config/env.js';

/**
 * Deliberately loose database typing: rows are `unknown` to the compiler and are validated with
 * Zod in each repository (`parseRows`) instead of trusting generated types.
 */
interface LooseDatabase {
  public: {
    Tables: Record<
      string,
      {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      }
    >;
    Views: Record<string, never>;
    Functions: Record<string, { Args: Record<string, unknown>; Returns: unknown }>;
  };
}

/** A Supabase client acting as ONE verified end user. PostgreSQL RLS evaluates that user. */
export type UserClient = SupabaseClient<LooseDatabase>;

export type UserClientFactory = (accessToken: string) => UserClient;

export interface UserClientOptions {
  /** Test seam: replaces the network `fetch`. Never set in production code paths. */
  readonly fetch?: typeof fetch;
}

/**
 * Creates the DEFAULT database access path: a user-scoped client.
 *
 * - The client API key is the PUBLISHABLE (anon) key. No service-role/secret key is accepted or
 *   configured anywhere in this application (see `SupabaseConfig`).
 * - The user's already-VERIFIED access token is forwarded as the Bearer token, so PostgREST
 *   sets the database role to `authenticated` and `auth.uid()` to that user. RLS then decides
 *   what the request can see and change.
 * - A new client is created per request and holds no session: nothing is persisted, refreshed
 *   or shared between users.
 *
 * Callers must only pass a token that `TokenVerifier.verify` has accepted for this request.
 */
export function createUserClientFactory(
  config: SupabaseConfig,
  options: UserClientOptions = {},
): UserClientFactory {
  return (accessToken: string): UserClient =>
    createClient<LooseDatabase>(config.url, config.publishableKey, {
      // `accessToken` makes the client use the supplied JWT for every request and disables the
      // client-side auth state machine entirely (no storage, refresh timers or session reads).
      accessToken: () => Promise.resolve(accessToken),
      ...(options.fetch === undefined ? {} : { global: { fetch: options.fetch } }),
    });
}
