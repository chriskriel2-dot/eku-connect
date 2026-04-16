import { createClient as createSupabaseClient } from '@supabase/supabase-js';

/**
 * Admin Supabase client that bypasses Row Level Security.
 * Only use this server-side for trusted operations (e.g., audit logging,
 * background jobs, admin tasks).
 *
 * NEVER expose this client or the service role key to the browser.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
