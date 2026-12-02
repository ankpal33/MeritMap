import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * The browser's Supabase client.
 *
 * - Configured ONLY from the build-time constants `__SUPABASE_URL__` and
 *   `__SUPABASE_PUBLISHABLE_KEY__` (see webpack.config.js). The publishable key is the public
 *   client key; it is useless without a signed-in user's own JWT. No service-role or secret key
 *   is used or accepted here: a privileged key is treated as invalid configuration, because
 *   anything placed in this bundle is public.
 * - Missing or invalid configuration NEVER throws at import time. The rest of the application
 *   (still running on mock data) keeps working; callers check `supabaseConfigStatus` or receive
 *   `null` from `getSupabaseClient()`.
 * - Exactly one client is created, lazily, on first use.
 */

export type SupabaseConfigStatus =
  | { readonly configured: true }
  | {
      readonly configured: false;
      /** Static, value-free descriptions. Never contains the configured URL or key. */
      readonly problems: readonly string[];
    };

const LOCAL_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname));
  } catch {
    return false;
  }
}

/** Detects a secret/service-role key pasted by mistake. A guard, not a verification. */
function isPrivilegedKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  const segments = key.split('.');
  if (segments.length !== 3 || segments[1] === undefined) return false;
  try {
    const payload: unknown = JSON.parse(atob(segments[1].replace(/-/g, '+').replace(/_/g, '/')));
    return (
      typeof payload === 'object' &&
      payload !== null &&
      (payload as { role?: unknown }).role === 'service_role'
    );
  } catch {
    return false;
  }
}

function evaluateConfig(url: string, publishableKey: string): SupabaseConfigStatus {
  const problems: string[] = [];

  if (url === '') {
    problems.push('SUPABASE_URL is not set.');
  } else if (!isValidUrl(url)) {
    problems.push('SUPABASE_URL must be an https URL (http is allowed only for localhost).');
  }

  if (publishableKey === '') {
    problems.push('SUPABASE_PUBLISHABLE_KEY is not set.');
  } else if (isPrivilegedKey(publishableKey)) {
    problems.push('SUPABASE_PUBLISHABLE_KEY must be the publishable key, not a secret key.');
  }

  return problems.length === 0 ? { configured: true } : { configured: false, problems };
}

/** Evaluated once; the inputs are compile-time constants. */
export const supabaseConfigStatus: SupabaseConfigStatus = evaluateConfig(
  __SUPABASE_URL__,
  __SUPABASE_PUBLISHABLE_KEY__,
);

/**
 * The single client instance is cached on `globalThis` rather than in a module variable, so a
 * webpack hot-reload of this module cannot create a second client sharing the same storage key.
 */
const CLIENT_KEY = Symbol.for('meritmap.supabase.client');
type ClientHolder = { [CLIENT_KEY]?: SupabaseClient };

/**
 * Returns the one shared Supabase client, or `null` when configuration is missing or invalid.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseConfigStatus.configured) return null;

  const holder = globalThis as ClientHolder;
  holder[CLIENT_KEY] ??= createClient(__SUPABASE_URL__, __SUPABASE_PUBLISHABLE_KEY__, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return holder[CLIENT_KEY];
}
