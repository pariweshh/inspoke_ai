import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '@/types/database.types'
import type { WorkOrderFilters, WorkOrderUpdateInput } from '@/lib/schemas/work-order'
import { NotFoundError } from '@/lib/errors'

/**
 * Work order data access. Every call runs on the caller's user-scoped Supabase
 * client, so RLS keyed on organization_id is the isolation boundary — these
 * functions never accept or trust an organization_id from client input. Writes
 * touch only the manually editable fields; assignee_id stays null (no v1
 * assignment) and organization_id/unit/inspection are never reassigned here.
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

/** A work order with its unit/property context, for the detail header. */
export interface WorkOrderDetail {
  workOrder: WorkOrder
  unitLabel: string
  propertyName: string
}

// supabase-js types embedded relations loosely; this is the shape we select.
interface WorkOrderRow extends WorkOrder {
  unit: { unit_label: string; property: { name: string } | null } | null
}

const LIST_SELECT = '*, unit:units(unit_label, property:properties(name))'

// Blank optional input → null in the DB (lets edits clear an optional field).
function blankToNull(value: string | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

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

/** The caller's org work orders, most recent first, optionally filtered by unit
 *  and/or status. RLS scopes the read; the unit filter is re-checked by RLS. */
export async function listWorkOrders(
  supabase: SupabaseClient<Database>,
  filters: WorkOrderFilters = {},
  limit = 100,
): Promise<WorkOrderListItem[]> {
  let query = supabase
    .from('work_orders')
    .select(LIST_SELECT)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (filters.unit_id) query = query.eq('unit_id', filters.unit_id)
  if (filters.status) query = query.eq('status', filters.status)

  const { data, error } = await query
  if (error) throw new Error(`Failed to list work orders: ${error.message}`)
  return ((data ?? []) as unknown as WorkOrderRow[]).map(toListItem)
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

/** A single work order with its unit/property. RLS scopes the read; a foreign or
 *  unknown id matches no row → null (caller maps to notFound). */
export async function getWorkOrder(
  supabase: SupabaseClient<Database>,
  id: string,
): Promise<WorkOrderDetail | null> {
  const { data, error } = await supabase
    .from('work_orders')
    .select(LIST_SELECT)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(`Failed to load work order: ${error.message}`)
  if (!data) return null

  const row = data as unknown as WorkOrderRow
  const { unit, ...workOrder } = row
  return {
    workOrder: workOrder as WorkOrder,
    unitLabel: unit?.unit_label ?? '',
    propertyName: unit?.property?.name ?? '',
  }
}

/** Updates the editable fields of the caller's own work order. RLS scopes the
 *  write, so a foreign/unknown id matches no row → NotFoundError (never a
 *  cross-org write). assignee_id is left untouched (stays null in v1). */
export async function updateWorkOrder(
  supabase: SupabaseClient<Database>,
  id: string,
  input: WorkOrderUpdateInput,
): Promise<WorkOrder> {
  const { data, error } = await supabase
    .from('work_orders')
    .update({
      title: input.title,
      description: blankToNull(input.description),
      location: blankToNull(input.location),
      priority: input.priority,
      status: input.status,
    })
    .eq('id', id)
    .select('*')
    .maybeSingle()
  if (error) throw new Error(`Failed to update work order: ${error.message}`)
  if (!data) throw new NotFoundError('Work order not found')
  return data
}
