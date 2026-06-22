import { redirect } from 'next/navigation'
import { getSessionContext } from '@/lib/auth/session'
import { listInspections } from '@/lib/inspections/repository'
import { InspectionsView } from '@/components/inspections/InspectionsView'

/**
 * Inspections area. Server component: reads the caller's org inspections on the
 * user-scoped client (RLS-scoped) and hands them to a read-only view. The (app)
 * layout already guards auth; we re-check defensively.
 */
export default async function InspectionsPage() {
  const ctx = await getSessionContext()
  if (!ctx) redirect('/login')

  const inspections = await listInspections(ctx.supabase)
  return <InspectionsView inspections={inspections} />
}
