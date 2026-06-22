import { NextResponse } from 'next/server'
import { getSessionContext } from '@/lib/auth/session'
import type { VapiSession } from '@/lib/vapi/config'

export const runtime = 'nodejs'

/**
 * Returns the browser-safe Vapi config (public key + assistant id), gated behind
 * an authenticated session. Private provider keys never leave the server / Vapi.
 */
export async function GET(): Promise<Response> {
  const ctx = await getSessionContext()
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const session: VapiSession = {
    publicKey: process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY ?? null,
    assistantId: process.env.VAPI_ASSISTANT_ID ?? null,
  }
  return NextResponse.json(session)
}
