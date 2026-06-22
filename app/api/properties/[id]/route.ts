import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'
import { getSessionContext } from '@/lib/auth/session'
import { rateLimit } from '@/lib/ratelimit/limiter'
import { badOrigin } from '@/lib/http/origin'
import { propertyUpdateInput } from '@/lib/schemas/property'
import { updateProperty } from '@/lib/properties/repository'
import { NotFoundError } from '@/lib/errors'

// Uses the Node-only Supabase server client; never the Edge runtime.
export const runtime = 'nodejs'

/**
 * Single property. PATCH edits the caller's own property; RLS scopes the write
 * so a foreign id resolves to no row → 404. organization_id is never editable.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const originError = badOrigin(request)
  if (originError) return originError

  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid property id' }, { status: 400 })
  }

  const limit = rateLimit(`${ctx.orgId}:${ctx.userId}:property-write`)
  if (!limit.ok) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  try {
    const input = propertyUpdateInput.parse(body)
    const property = await updateProperty(ctx.supabase, id, input)
    return NextResponse.json({ property })
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Validation failed', issues: error.issues }, { status: 422 })
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }
    console.error('update property failed:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
