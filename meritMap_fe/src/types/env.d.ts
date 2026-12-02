/**
 * Build-time constants injected by webpack's DefinePlugin (see webpack.config.js).
 *
 * This is the complete, allowlisted set. Each value is PUBLIC: it is inlined into the shipped
 * JavaScript. Never add a secret or a service-role key. An unset value is the empty string.
 */

/** Supabase project URL, e.g. https://<project-ref>.supabase.co */
declare const __SUPABASE_URL__: string;

/** Supabase PUBLISHABLE (anon) key. Safe for browsers; never the service-role/secret key. */
declare const __SUPABASE_PUBLISHABLE_KEY__: string;

/** Base URL of the MeritMap Express API, e.g. http://127.0.0.1:4000/api/v1 */
declare const __API_BASE_URL__: string;
