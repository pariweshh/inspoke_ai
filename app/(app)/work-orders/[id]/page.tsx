import { notFound, redirect } from 'next/navigation'
import { getSessionContext } from '@/lib/auth/session'
import { getWorkOrder } from '@/lib/work-orders/repository'
import { WorkOrderDetailView } from '@/components/work-orders/WorkOrderDetailView'

/**
 * Work order detail. Server component: loads the work order on the user-scoped
 * client (RLS-scoped). A foreign/unknown id resolves to no row → notFound(). The
 * view shows read-only context and owns the edit form (status/priority/text).
 */
export default async function WorkOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const ctx = await getSessionContext()
  if (!ctx) redirect('/login')

  const { id } = await params
  const detail = await getWorkOrder(ctx.supabase, id)
  if (!detail) notFound()

  return <WorkOrderDetailView detail={detail} />
}
