import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { getSessionContext } from '@/lib/auth/session'
import { rateLimit } from '@/lib/ratelimit/limiter'
import { commitInspection } from '@/lib/tools/commit-inspection'
import { badOrigin } from '@/lib/http/origin'

// Uses Node-only APIs (Supabase server client); never the Edge runtime.
export const runtime = 'nodejs'

/**
 * commit_inspection endpoint — STATE-CHANGING. Triggered ONLY by the UI Confirm
 * action (or a spoken "confirm" matched client-side that fires the same handler).
 * The LLM has no commit tool. Server re-validates everything and is idempotent.
 */
export async function POST(request: Request): Promise<Response> {
  const originError = badOrigin(request)
  if (originError) return originError

  const ctx = await getSessionContext()
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const limit = rateLimit(`${ctx.orgId}:${ctx.userId}:commit`)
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
    const result = await commitInspection(ctx.supabase, { orgId: ctx.orgId, userId: ctx.userId }, body)
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: 'Validation failed', issues: error.issues }, { status: 422 })
    }
    console.error('commit_inspection failed:', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
