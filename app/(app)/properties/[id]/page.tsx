import { notFound, redirect } from 'next/navigation'
import { getSessionContext } from '@/lib/auth/session'
import { getProperty } from '@/lib/properties/repository'
import { listUnits } from '@/lib/units/repository'
import { PropertyDetailView } from '@/components/properties/PropertyDetailView'

/**
 * Property detail. Server component: loads the property and its units on the
 * user-scoped client (RLS-scoped). A foreign/unknown id resolves to no row →
 * notFound(). The client view owns the edit form and the units management UI.
 */
export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const ctx = await getSessionContext()
  if (!ctx) redirect('/login')

  const { id } = await params
  const property = await getProperty(ctx.supabase, id)
  if (!property) notFound()

  const units = await listUnits(ctx.supabase, property.id)
  return <PropertyDetailView property={property} units={units} />
}
