import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '@/types/database.types'

/**
 * Work order data access. Every call runs on the caller's user-scoped Supabase
 * client, so RLS keyed on organization_id is the isolation boundary — these
 * functions never accept or trust an organization_id from client input.
 */

export type WorkOrder = Tables<'work_orders'>

/** A scannable row for any work-order list (org list and inspection detail). */
export interface WorkOrderListItem {
  id: string
  title: string
  status: WorkOrder['status']
  priority: WorkOrder['priority']
  location: string | null
  unitLabel: string
  propertyName: string
  createdAt: string
}

// supabase-js types embedded relations loosely; this is the shape we select.
interface WorkOrderRow extends WorkOrder {
  unit: { unit_label: string; property: { name: string } | null } | null
}

const LIST_SELECT = '*, unit:units(unit_label, property:properties(name))'

function toListItem(row: WorkOrderRow): WorkOrderListItem {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    priority: row.priority,
    location: row.location,
    unitLabel: row.unit?.unit_label ?? '',
    propertyName: row.unit?.property?.name ?? '',
    createdAt: row.created_at,
  }
}

/** The work orders an inspection generated, newest first. RLS-scoped. */
export async function listWorkOrdersForInspection(
  supabase: SupabaseClient<Database>,
  inspectionId: string,
): Promise<WorkOrderListItem[]> {
  const { data, error } = await supabase
    .from('work_orders')
    .select(LIST_SELECT)
    .eq('inspection_id', inspectionId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(`Failed to list work orders: ${error.message}`)
  return ((data ?? []) as unknown as WorkOrderRow[]).map(toListItem)
}
