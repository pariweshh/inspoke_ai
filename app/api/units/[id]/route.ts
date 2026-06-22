import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'
import { getSessionContext } from '@/lib/auth/session'
import { rateLimit } from '@/lib/ratelimit/limiter'
import { badOrigin } from '@/lib/http/origin'
import { unitUpdateInput } from '@/lib/schemas/unit'
import { updateUnit } from '@/lib/units/repository'
import { NotFoundError, ConflictError } from '@/lib/errors'

// Uses the Node-only Supabase server client; never the Edge runtime.
export const runtime = 'nodejs'

/**
 * Single unit. PATCH edits label/floor of the caller's own unit; RLS scopes the
 * write so a foreign id resolves to no row -> 404. org/property are not editable.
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
    return NextResponse.json({ error: 'Invalid unit id' }, { status: 400 })
  }

  const limit = rateLimit(`${ctx.orgId}:${ctx.userId}:unit-write`)
  if (!limit.ok) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  try {
    const input = unitUpdateInput.parse(body)
    const unit = await updateUnit(ctx.supabase, id, input)
    return NextResponse.json({ unit })
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Validation failed', issues: error.issues }, { status: 422 })
    }
    if (error instanceof ConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: 'Unit not found' }, { status: 404 })
    }
    console.error('update unit failed:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
