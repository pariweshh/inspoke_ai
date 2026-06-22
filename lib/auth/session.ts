import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export interface SessionContext {
  userId: string
  orgId: string
  /** The user-scoped client the context was resolved with — reuse it so RLS stays the live backstop. */
  supabase: SupabaseClient<Database>
}

/**
 * Resolves the authenticated user and their organization_id from the session.
 * `organization_id` comes ONLY from here (the DB profile keyed to the verified
 * auth user) — never from the model, transcript, or client input.
 * Uses getUser() (contacts the Auth server to verify the token), not getSession().
 * Returns null when unauthenticated or the user has no org profile.
 */
export async function getSessionContext(): Promise<SessionContext | null> {
  const supabase = await createSupabaseServerClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) return null

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('organization_id')
    .eq('id', user.id)
    .single()
  if (profileError || !profile) return null

  return { userId: user.id, orgId: profile.organization_id, supabase }
}
