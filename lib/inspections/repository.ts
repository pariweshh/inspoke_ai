import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '@/types/database.types'

/**
 * Inspection data access (read-only). Every call runs on the caller's
 * user-scoped Supabase client, so RLS keyed on organization_id is the isolation
 * boundary — these functions never accept or trust an organization_id from
 * client input. Inspections and findings are an immutable record; there is no
 * create/update/delete here (the hero loop owns creation via the commit RPC).
 */

export type Inspection = Tables<'inspections'>
export type Finding = Tables<'findings'>

/** A row for the inspections list: the inspection plus where it happened and how
 *  many work orders it generated, so the list is scannable without a second query. */
export interface InspectionListItem {
  id: string
  type: Inspection['type']
  status: Inspection['status']
  summary: string | null
  conductedAt: string
  unitLabel: string
  propertyName: string
  workOrderCount: number
}

/** An inspection with its unit/property context, for the detail header. */
export interface InspectionDetail {
  inspection: Inspection
  unitLabel: string
  propertyName: string
}

// supabase-js types embedded relations loosely; this is the shape we select.
interface InspectionRow extends Inspection {
  unit: { unit_label: string; property: { name: string } | null } | null
  work_orders: { count: number }[]
}

const LIST_SELECT =
  '*, unit:units(unit_label, property:properties(name)), work_orders(count)'

function toListItem(row: InspectionRow): InspectionListItem {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    summary: row.summary,
    conductedAt: row.conducted_at,
    unitLabel: row.unit?.unit_label ?? '',
    propertyName: row.unit?.property?.name ?? '',
    workOrderCount: row.work_orders[0]?.count ?? 0,
  }
}

/** The caller's org inspections, most recent first. Limited for a calm field list. */
export async function listInspections(
  supabase: SupabaseClient<Database>,
  limit = 50,
): Promise<InspectionListItem[]> {
  const { data, error } = await supabase
    .from('inspections')
    .select(LIST_SELECT)
    .order('conducted_at', { ascending: false })
    .limit(limit)
  if (error) throw new Error(`Failed to list inspections: ${error.message}`)
  return ((data ?? []) as unknown as InspectionRow[]).map(toListItem)
}

/** A single inspection with its unit/property. RLS scopes the read; a foreign or
 *  unknown id matches no row → null (caller maps to notFound). */
export async function getInspection(
  supabase: SupabaseClient<Database>,
  id: string,
): Promise<InspectionDetail | null> {
  const { data, error } = await supabase
    .from('inspections')
    .select('*, unit:units(unit_label, property:properties(name))')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(`Failed to load inspection: ${error.message}`)
  if (!data) return null

  const row = data as unknown as InspectionRow & { unit: InspectionRow['unit'] }
  const { unit, ...inspection } = row
  return {
    inspection: inspection as Inspection,
    unitLabel: unit?.unit_label ?? '',
    propertyName: unit?.property?.name ?? '',
  }
}

/** Findings for an inspection, in dictation order. RLS-scoped. */
export async function listFindingsForInspection(
  supabase: SupabaseClient<Database>,
  inspectionId: string,
): Promise<Finding[]> {
  const { data, error } = await supabase
    .from('findings')
    .select('*')
    .eq('inspection_id', inspectionId)
    .order('position', { ascending: true })
  if (error) throw new Error(`Failed to list findings: ${error.message}`)
  return data ?? []
}
