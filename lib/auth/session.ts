import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { ensureOrgForUser } from '@/lib/auth/onboard'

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
 * Returns null only when unauthenticated. A verified user with no profile is
 * onboarded here (one org + an 'owner' profile) — the self-serve signup safety net.
 */
export async function getSessionContext(): Promise<SessionContext | null> {
  const supabase = await createSupabaseServerClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) return null

  const { data: profile } = await supabase
    .from('users')
    .select('organization_id')
    .eq('id', user.id)
    .maybeSingle()
  if (profile) {
    return { userId: user.id, orgId: profile.organization_id, supabase }
  }

  // Safety net: a verified user with no profile (a partial signup, or a user
  // created out of band) is onboarded on the spot, so they're never locked out.
  // The service role is used only for this onboarding write.
  const admin = createSupabaseAdminClient()
  const orgId = await ensureOrgForUser(admin, user.id, user.email ?? '')
  return { userId: user.id, orgId, supabase }
}
