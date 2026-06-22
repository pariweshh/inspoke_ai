import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import { env } from '@/lib/env'

/**
 * Service-role Supabase client. BYPASSES RLS. Use ONLY for privileged
 * onboarding (org creation) and local seeding/tests — NEVER in the hero loop.
 * The hero loop must use the user-scoped server client so RLS stays a live
 * backstop.
 */
export function createSupabaseAdminClient() {
  return createClient<Database>(env.supabaseUrl(), env.supabaseServiceRoleKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
