import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database.types'
import { env } from '@/lib/env'

/**
 * User-scoped Supabase client for Server Components, Route Handlers, and the
 * auth callback. Runs in the AUTHENTICATED USER's context so RLS is a live
 * backstop. Always create a fresh client per request — never share one across
 * requests. Uses the getAll/setAll cookie methods required by @supabase/ssr.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(env.supabaseUrl(), env.supabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Called from a Server Component that cannot set cookies. proxy.ts
          // refreshes the session on each request, so this is safe to ignore.
        }
      },
    },
  })
}
