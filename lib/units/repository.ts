import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '@/types/database.types'
import type { UnitCreateInput, UnitUpdateInput } from '@/lib/schemas/unit'
import { NotFoundError, OrgScopeError, ConflictError } from '@/lib/errors'

/**
 * Unit data access. Runs on the caller's user-scoped client so RLS keyed on
 * organization_id is the isolation boundary. organization_id is set from the
 * session on create — never from client input. On create the chosen property is
 * re-verified against the caller's org before insert.
 */

export type Unit = Tables<'units'>

/** A unit option for the inspection picker: org-scoped, with its property name. */
export interface UnitOption {
  unit_id: string
  unit_label: string
  property_id: string
  property_name: string
}

// Postgres unique_violation (units unique (property_id, unit_label)).
const UNIQUE_VIOLATION = '23505'

function blankToNull(value: string | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export async function listUnits(
  supabase: SupabaseClient<Database>,
  propertyId: string,
): Promise<Unit[]> {
  const { data, error } = await supabase
    .from('units')
    .select('*')
    .eq('property_id', propertyId)
    .order('unit_label', { ascending: true })
  if (error) throw new Error(`Failed to list units: ${error.message}`)
  return data ?? []
}

/** Org-wide units joined with their property name, for the inspection picker. */
export async function listOrgUnitsForPicker(
  supabase: SupabaseClient<Database>,
): Promise<UnitOption[]> {
  const { data, error } = await supabase
    .from('units')
    .select('id, unit_label, property:properties(id, name)')
    .order('unit_label', { ascending: true })
  if (error) throw new Error(`Failed to list units: ${error.message}`)

  // The embedded to-one relation is typed loosely by supabase-js; normalize it.
  const rows = (data ?? []) as unknown as Array<{
    id: string
    unit_label: string
    property: { id: string; name: string } | null
  }>
  return rows.map((row) => ({
    unit_id: row.id,
    unit_label: row.unit_label,
    property_id: row.property?.id ?? '',
    property_name: row.property?.name ?? '',
  }))
}

export async function createUnit(
  supabase: SupabaseClient<Database>,
  orgId: string,
  input: UnitCreateInput,
): Promise<Unit> {
  // The chosen property MUST belong to the caller's org. RLS scopes this read,
  // so a foreign/unknown property_id returns nothing -> reject. This is what
  // stops a unit being attached to another org's property.
  const { data: property, error: propError } = await supabase
    .from('properties')
    .select('id')
    .eq('id', input.property_id)
    .maybeSingle()
  if (propError) throw new Error(`Failed to verify property: ${propError.message}`)
  if (!property) throw new OrgScopeError('Property not found in your organization')

  const { data, error } = await supabase
    .from('units')
    .insert({
      organization_id: orgId, // from the session — never client input
      property_id: input.property_id,
      unit_label: input.unit_label,
      floor: blankToNull(input.floor),
    })
    .select('*')
    .single()
  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      throw new ConflictError('A unit with that label already exists for this property')
    }
    throw new Error(`Failed to create unit: ${error.message}`)
  }
  return data
}

export async function updateUnit(
  supabase: SupabaseClient<Database>,
  id: string,
  input: UnitUpdateInput,
): Promise<Unit> {
  // RLS scopes the update to the caller's org; a foreign id matches no row.
  const { data, error } = await supabase
    .from('units')
    .update({ unit_label: input.unit_label, floor: blankToNull(input.floor) })
    .eq('id', id)
    .select('*')
    .maybeSingle()
  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      throw new ConflictError('A unit with that label already exists for this property')
    }
    throw new Error(`Failed to update unit: ${error.message}`)
  }
  if (!data) throw new NotFoundError('Unit not found')
  return data
}
