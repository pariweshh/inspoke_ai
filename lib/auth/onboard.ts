import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'

/**
 * Self-serve onboarding. Ensures the authenticated user has exactly ONE
 * organization and ONE 'owner' profile, then returns their organization_id.
 *
 * Requires a SERVICE-ROLE client (bypasses RLS) — this is the only place the
 * service role writes outside seeding. Used both at signup and as the
 * session-init safety net (a verified user with no profile is onboarded on the
 * next request). organization_id and role are set HERE, server-side, never from
 * client input; the account that triggers onboarding is always the 'owner'.
 *
 * Idempotent: the profile PK is the auth user id, so repeat calls return the
 * existing org. If the profile write fails after the org is created, the org is
 * deleted (compensation) so a user is never left half-onboarded. A rare orphan
 * org from a double failure is acceptable and intentionally not cleaned up here.
 */
function orgNameForEmail(email: string): string {
  const local = email.split('@')[0]?.trim()
  return local ? `${local}'s Organization` : 'My Organization'
}

export async function ensureOrgForUser(
  admin: SupabaseClient<Database>,
  userId: string,
  email: string,
): Promise<string> {
  const { data: existing } = await admin
    .from('users')
    .select('organization_id')
    .eq('id', userId)
    .maybeSingle()
  if (existing) return existing.organization_id

  const { data: org, error: orgError } = await admin
    .from('organizations')
    .insert({ name: orgNameForEmail(email) })
    .select('id')
    .single()
  if (orgError || !org) {
    throw new Error(`onboarding failed to create organization: ${orgError?.message ?? 'unknown error'}`)
  }

  const { error: profileError } = await admin
    .from('users')
    .insert({ id: userId, organization_id: org.id, email, role: 'owner' })

  if (profileError) {
    // A concurrent request may have created the profile between our check and
    // insert. Re-read, then drop the org we just made (no profile points at it).
    const { data: raced } = await admin
      .from('users')
      .select('organization_id')
      .eq('id', userId)
      .maybeSingle()
    await admin.from('organizations').delete().eq('id', org.id)
    if (raced) return raced.organization_id
    throw new Error(`onboarding failed to create profile: ${profileError.message}`)
  }

  return org.id
}
