import { redirect } from 'next/navigation'
import { getSessionContext } from '@/lib/auth/session'
import { listWorkOrders } from '@/lib/work-orders/repository'
import { listOrgUnitsForPicker } from '@/lib/units/repository'
import { workOrderFilters } from '@/lib/schemas/work-order'
import { WorkOrdersView } from '@/components/work-orders/WorkOrdersView'

/**
 * Work orders area. Server component: parses the (untrusted) filter query, reads
 * the caller's org work orders and unit options on the user-scoped client
 * (RLS-scoped), and hands them to the view. Invalid filter values are dropped to
 * "no filter" so a bad query never blanks the list. The (app) layout guards auth.
 */
export default async function WorkOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ unit?: string; status?: string }>
}) {
  const ctx = await getSessionContext()
  if (!ctx) redirect('/login')

  const raw = await searchParams
  const filters = workOrderFilters.parse({ unit_id: raw.unit, status: raw.status })

  const [workOrders, units] = await Promise.all([
    listWorkOrders(ctx.supabase, filters),
    listOrgUnitsForPicker(ctx.supabase),
  ])

  return <WorkOrdersView workOrders={workOrders} units={units} filters={filters} />
}
