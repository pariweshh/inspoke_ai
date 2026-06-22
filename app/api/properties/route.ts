import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { getSessionContext } from '@/lib/auth/session'
import { rateLimit } from '@/lib/ratelimit/limiter'
import { badOrigin } from '@/lib/http/origin'
import { propertyCreateInput } from '@/lib/schemas/property'
import { listProperties, createProperty } from '@/lib/properties/repository'

// Uses the Node-only Supabase server client; never the Edge runtime.
export const runtime = 'nodejs'

/**
 * Properties collection. GET lists the caller's org properties (RLS-scoped);
 * POST creates one with organization_id derived from the session — never client
 * input. Mirrors the tool routes: same-origin guard + per-user rate limit.
 */
export async function GET(): Promise<Response> {
  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const properties = await listProperties(ctx.supabase)
    return NextResponse.json({ properties })
  } catch (error) {
    console.error('list properties failed:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: Request): Promise<Response> {
  const originError = badOrigin(request)
  if (originError) return originError

  const ctx = await getSessionContext()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const limit = rateLimit(`${ctx.orgId}:${ctx.userId}:property-write`)
  if (!limit.ok) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  try {
    const input = propertyCreateInput.parse(body)
    const property = await createProperty(ctx.supabase, ctx.orgId, input)
    return NextResponse.json({ property }, { status: 201 })
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Validation failed', issues: error.issues }, { status: 422 })
    }
    console.error('create property failed:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
