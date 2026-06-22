import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
const TEST_PASSWORD = 'Password123!'

/** Service-role client — bypasses RLS. Single factory shared with seeding. */
export function adminClient(): SupabaseClient<Database> {
  return createSupabaseAdminClient()
}

export interface Tenant {
  orgId: string
  userId: string
  email: string
  /** Authenticated as the user — RLS applies, mirroring the hero-loop runtime. */
  client: SupabaseClient<Database>
  propertyId: string
  propertyName: string
  unitId: string
  unitLabel: string
}

interface CreateTenantOptions {
  orgName: string
  propertyName: string
  city?: string
  addressLine1?: string
  unitLabel: string
}

export async function createTenant(
  admin: SupabaseClient<Database>,
  options: CreateTenantOptions,
): Promise<Tenant> {
  const email = `t_${crypto.randomUUID()}@test.local`

  const { data: org, error: orgError } = await admin
    .from('organizations')
    .insert({ name: options.orgName })
    .select('id')
    .single()
  if (orgError || !org) throw new Error(`createTenant org: ${orgError?.message}`)

  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email,
    password: TEST_PASSWORD,
    email_confirm: true,
  })
  if (userError || !created.user) throw new Error(`createTenant auth user: ${userError?.message}`)
  const userId = created.user.id

  const { error: profileError } = await admin
    .from('users')
    .insert({ id: userId, organization_id: org.id, email, role: 'inspector' })
  if (profileError) throw new Error(`createTenant profile: ${profileError.message}`)

  const { data: property, error: propertyError } = await admin
    .from('properties')
    .insert({
      organization_id: org.id,
      name: options.propertyName,
      address_line1: options.addressLine1 ?? null,
      city: options.city ?? null,
    })
    .select('id')
    .single()
  if (propertyError || !property) throw new Error(`createTenant property: ${propertyError?.message}`)

  const { data: unit, error: unitError } = await admin
    .from('units')
    .insert({ organization_id: org.id, property_id: property.id, unit_label: options.unitLabel })
    .select('id')
    .single()
  if (unitError || !unit) throw new Error(`createTenant unit: ${unitError?.message}`)

  const client = createClient<Database>(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error: signInError } = await client.auth.signInWithPassword({
    email,
    password: TEST_PASSWORD,
  })
  if (signInError) throw new Error(`createTenant signIn: ${signInError.message}`)

  return {
    orgId: org.id,
    userId,
    email,
    client,
    propertyId: property.id,
    propertyName: options.propertyName,
    unitId: unit.id,
    unitLabel: options.unitLabel,
  }
}

/** Adds a second property+unit to a tenant (used to create unit ambiguity). */
export async function addPropertyWithUnit(
  admin: SupabaseClient<Database>,
  tenant: Tenant,
  propertyName: string,
  unitLabel: string,
): Promise<{ propertyId: string; unitId: string }> {
  const { data: property, error: propertyError } = await admin
    .from('properties')
    .insert({ organization_id: tenant.orgId, name: propertyName })
    .select('id')
    .single()
  if (propertyError || !property) throw new Error(`addPropertyWithUnit property: ${propertyError?.message}`)

  const { data: unit, error: unitError } = await admin
    .from('units')
    .insert({ organization_id: tenant.orgId, property_id: property.id, unit_label: unitLabel })
    .select('id')
    .single()
  if (unitError || !unit) throw new Error(`addPropertyWithUnit unit: ${unitError?.message}`)

  return { propertyId: property.id, unitId: unit.id }
}

export async function cleanupTenant(admin: SupabaseClient<Database>, tenant: Tenant): Promise<void> {
  await admin.from('organizations').delete().eq('id', tenant.orgId)
  await admin.auth.admin.deleteUser(tenant.userId)
}

/** Counts the domain rows that the hero loop writes, scoped to an org. */
export async function countDomainRows(
  admin: SupabaseClient<Database>,
  orgId: string,
): Promise<Record<string, number>> {
  const tables = ['inspections', 'findings', 'work_orders', 'audit_log'] as const
  const counts: Record<string, number> = {}
  for (const table of tables) {
    const { count } = await admin
      .from(table)
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', orgId)
    counts[table] = count ?? 0
  }
  return counts
}
