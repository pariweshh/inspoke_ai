import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/database.types'

/**
 * Browser Supabase client for client components. Holds the user session via
 * cookies (auto-managed). The hero loop's tool calls are brokered through the
 * browser, so requests to our Route Handlers carry this session.
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
