import { notFound, redirect } from 'next/navigation'
import { getSessionContext } from '@/lib/auth/session'
import {
  getInspection,
  listFindingsForInspection,
} from '@/lib/inspections/repository'
import { listWorkOrdersForInspection } from '@/lib/work-orders/repository'
import { InspectionDetailView } from '@/components/inspections/InspectionDetailView'

/**
 * Inspection detail. Server component: loads the inspection, its findings, and
 * the work orders it generated — all on the user-scoped client (RLS-scoped). A
 * foreign/unknown id resolves to no row → notFound(). Read-only: inspections and
 * findings are an immutable record.
 */
export default async function InspectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const ctx = await getSessionContext()
  if (!ctx) redirect('/login')

  const { id } = await params
  const detail = await getInspection(ctx.supabase, id)
  if (!detail) notFound()

  const [findings, workOrders] = await Promise.all([
    listFindingsForInspection(ctx.supabase, detail.inspection.id),
    listWorkOrdersForInspection(ctx.supabase, detail.inspection.id),
  ])

  return <InspectionDetailView detail={detail} findings={findings} workOrders={workOrders} />
}
