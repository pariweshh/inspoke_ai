import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'
import { getSessionContext } from '@/lib/auth/session'
import { rateLimit } from '@/lib/ratelimit/limiter'
import { badOrigin } from '@/lib/http/origin'
import { workOrderUpdateInput } from '@/lib/schemas/work-order'
import { updateWorkOrder } from '@/lib/work-orders/repository'
import { NotFoundError } from '@/lib/errors'

// Uses the Node-only Supabase server client; never the Edge runtime.
export const runtime = 'nodejs'

/**
 * Single work order. PATCH edits the caller's own work order; RLS scopes the
 * write so a foreign id resolves to no row → 404. status/priority are validated
 * against the locked enums before any write (invalid values → 422). The org,
 * unit, inspection and assignee are never editable here.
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
    return NextResponse.json({ error: 'Invalid work order id' }, { status: 400 })
  }

  const limit = rateLimit(`${ctx.orgId}:${ctx.userId}:work-order-write`)
  if (!limit.ok) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  try {
    const input = workOrderUpdateInput.parse(body)
    const workOrder = await updateWorkOrder(ctx.supabase, id, input)
    return NextResponse.json({ workOrder })
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Validation failed', issues: error.issues }, { status: 422 })
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: 'Work order not found' }, { status: 404 })
    }
    console.error('update work order failed:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
