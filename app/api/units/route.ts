import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { getSessionContext } from '@/lib/auth/session'
import { rateLimit } from '@/lib/ratelimit/limiter'
import { badOrigin } from '@/lib/http/origin'
import { unitCreateInput } from '@/lib/schemas/unit'
import { listOrgUnitsForPicker, createUnit } from '@/lib/units/repository'
import { OrgScopeError, ConflictError } from '@/lib/errors'

// Uses the Node-only Supabase server client; never the Edge runtime.
export const runtime = 'nodejs'

/**
 * Units collection. GET returns the caller's org-wide units (with property
 * name) for the inspection picker. POST creates a unit: organization_id from
 * the session, and the property_id is re-verified against the caller's org
 * before insert (server-side, never trusting the client reference).
 */
export async function GET(): Promise<Response> {
  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const units = await listOrgUnitsForPicker(ctx.supabase)
    return NextResponse.json({ units })
  } catch (error) {
    console.error('list units failed:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: Request): Promise<Response> {
  const originError = badOrigin(request)
  if (originError) return originError

  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const limit = rateLimit(`${ctx.orgId}:${ctx.userId}:unit-write`)
  if (!limit.ok) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  try {
    const input = unitCreateInput.parse(body)
    const unit = await createUnit(ctx.supabase, ctx.orgId, input)
    return NextResponse.json({ unit }, { status: 201 })
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Validation failed', issues: error.issues }, { status: 422 })
    }
    if (error instanceof OrgScopeError) {
      return NextResponse.json({ error: error.message }, { status: 422 })
    }
    if (error instanceof ConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    console.error('create unit failed:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
