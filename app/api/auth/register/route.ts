import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { ensureOrgForUser } from '@/lib/auth/onboard'
import { registerInput } from '@/lib/schemas/register'

// Uses the service-role Supabase client (Node-only); never the Edge runtime.
export const runtime = 'nodejs'

/**
 * Self-serve signup. Creates the auth user (service role, email pre-confirmed)
 * and immediately provisions their organization + 'owner' profile via
 * ensureOrgForUser. The browser then signs in with the same credentials to
 * establish the session — organization_id is derived from that session for every
 * later read/write, and RLS stays the backstop. Credentials are never logged.
 */
export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const parsed = registerInput.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Enter a valid email and a password of at least 8 characters.' },
      { status: 400 },
    )
  }
  const { email, password } = parsed.data

  const admin = createSupabaseAdminClient()
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (createError || !created?.user) {
    const message = createError?.message ?? ''
    const alreadyExists = /already|exist|registered/i.test(message)
    return NextResponse.json(
      {
        error: alreadyExists
          ? 'An account with this email already exists. Please sign in.'
          : 'Could not create your account. Please try again.',
      },
      { status: alreadyExists ? 409 : 500 },
    )
  }

  try {
    await ensureOrgForUser(admin, created.user.id, email)
  } catch {
    // The auth user exists; the session-init safety net finishes onboarding on
    // first sign-in. Surface a recoverable message (no internal detail leaked).
    return NextResponse.json(
      { error: 'Account created, but workspace setup needs a moment. Please sign in to finish.' },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true }, { status: 201 })
}
