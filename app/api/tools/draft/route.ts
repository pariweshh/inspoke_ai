import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { getSessionContext } from '@/lib/auth/session'
import { rateLimit } from '@/lib/ratelimit/limiter'
import { draftInspection } from '@/lib/tools/draft-inspection'
import { badOrigin } from '@/lib/http/origin'

// Uses Node-only APIs (Supabase server client); never the Edge runtime.
export const runtime = 'nodejs'

/**
 * draft_inspection endpoint — READ-ONLY. Called by the browser, which brokers
 * the assistant's tool call. organization_id is derived from the session only.
 */
export async function POST(request: Request): Promise<Response> {
  const originError = badOrigin(request)
  if (originError) return originError

  const ctx = await getSessionContext()
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const limit = rateLimit(`${ctx.orgId}:${ctx.userId}:draft`)
  if (!limit.ok) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  try {
    const result = await draftInspection(ctx.supabase, body)
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Validation failed', issues: error.issues }, { status: 422 })
    }
    console.error('draft_inspection failed:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
