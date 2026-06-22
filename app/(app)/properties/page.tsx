import { redirect } from 'next/navigation'
import { getSessionContext } from '@/lib/auth/session'
import { listProperties } from '@/lib/properties/repository'
import { PropertiesView } from '@/components/properties/PropertiesView'

/**
 * Properties area. Server component: reads the caller's org properties on the
 * user-scoped client (RLS-scoped) and hands them to the client view, which owns
 * the create form. The (app) layout already guards auth; we re-check defensively.
 */
export default async function PropertiesPage() {
  const ctx = await getSessionContext()
  if (!ctx) redirect('/login')

  const properties = await listProperties(ctx.supabase)
  return <PropertiesView properties={properties} />
}
