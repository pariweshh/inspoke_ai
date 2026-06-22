import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '@/types/database.types'
import type { PropertyCreateInput, PropertyUpdateInput } from '@/lib/schemas/property'
import { NotFoundError } from '@/lib/errors'

/**
 * Property data access. Every call runs on the caller's user-scoped Supabase
 * client, so RLS (keyed on organization_id) is the isolation boundary — these
 * functions never accept or trust an organization_id from client input. On
 * create, organization_id is set from the server session (passed as orgId).
 */

export type Property = Tables<'properties'>

// Blank optional input → null in the DB (lets edits clear a field).
function blankToNull(value: string | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export async function listProperties(supabase: SupabaseClient<Database>): Promise<Property[]> {
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .order('name', { ascending: true })
  if (error) throw new Error(`Failed to list properties: ${error.message}`)
  return data ?? []
}

export async function getProperty(
  supabase: SupabaseClient<Database>,
  id: string,
): Promise<Property | null> {
  const { data, error } = await supabase.from('properties').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(`Failed to load property: ${error.message}`)
  return data ?? null
}

export async function createProperty(
  supabase: SupabaseClient<Database>,
  orgId: string,
  input: PropertyCreateInput,
): Promise<Property> {
  const { data, error } = await supabase
    .from('properties')
    .insert({
      organization_id: orgId, // from the server session — never client input
      name: input.name,
      address_line1: blankToNull(input.address_line1),
      city: blankToNull(input.city),
      state: blankToNull(input.state),
      postal_code: blankToNull(input.postal_code),
    })
    .select('*')
    .single()
  if (error || !data) throw new Error(`Failed to create property: ${error?.message ?? 'unknown error'}`)
  return data
}

export async function updateProperty(
  supabase: SupabaseClient<Database>,
  id: string,
  input: PropertyUpdateInput,
): Promise<Property> {
  // RLS scopes the update to the caller's org; a foreign/unknown id matches no
  // row, so maybeSingle() returns null → NotFoundError (never a cross-org write).
  const { data, error } = await supabase
    .from('properties')
    .update({
      name: input.name,
      address_line1: blankToNull(input.address_line1),
      city: blankToNull(input.city),
      state: blankToNull(input.state),
      postal_code: blankToNull(input.postal_code),
    })
    .eq('id', id)
    .select('*')
    .maybeSingle()
  if (error) throw new Error(`Failed to update property: ${error.message}`)
  if (!data) throw new NotFoundError('Property not found')
  return data
}
