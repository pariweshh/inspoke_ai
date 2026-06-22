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

  let originHost: string
  try {
    originHost = new URL(origin).host
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Same-origin requests are always safe — CSRF is a cross-origin attack, and a
  // browser cannot forge the Origin header. On Vercel/proxies the public host
  // the user actually requested arrives via x-forwarded-host. This lets the app
  // work on any deployment domain (e.g. rotating preview URLs) without per-deploy
  // config, while still blocking genuine cross-site POSTs.
  const selfHost = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (selfHost && originHost === selfHost) return null

  // Otherwise fall back to the configured site allowlist.
  const allowed = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  try {
    if (new URL(allowed).host === originHost) return null
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}
