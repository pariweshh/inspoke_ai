import { NextResponse } from 'next/server'

/**
 * Lightweight CSRF defense for state-changing endpoints. Rejects browser
 * requests whose Origin does not match our site. Non-browser clients (no Origin
 * header) pass through; browsers always send Origin on cross-site POSTs, and
 * SameSite=Lax cookies already block cross-site cookie attachment — this is
 * defense-in-depth. Returns a 403 response to short-circuit, or null to proceed.
 */
export function badOrigin(request: Request): NextResponse | null {
  const origin = request.headers.get('origin')
  if (!origin) return null

  const allowed = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  try {
    if (new URL(origin).origin !== new URL(allowed).origin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return null
}
