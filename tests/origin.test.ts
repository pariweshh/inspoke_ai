import { describe, it, expect, afterEach, vi } from 'vitest'
import { badOrigin } from '@/lib/http/origin'

/**
 * Unit tests for the CSRF origin guard. Pure header inspection — no Supabase.
 * Verifies same-origin requests always pass (so the app works on any deployment
 * domain, e.g. rotating Vercel preview URLs) while genuine cross-site POSTs are
 * still rejected with 403.
 */
function makeRequest(headers: Record<string, string>): Request {
  return new Request('https://service.example.com/api/tools/draft', {
    method: 'POST',
    headers,
  })
}

describe('badOrigin — CSRF defense', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('allows non-browser requests with no Origin header', () => {
    expect(badOrigin(makeRequest({}))).toBeNull()
  })

  it('allows same-origin requests matched via x-forwarded-host (Vercel/proxy)', () => {
    const req = makeRequest({
      origin: 'https://inspoke-abc123.vercel.app',
      'x-forwarded-host': 'inspoke-abc123.vercel.app',
      host: 'internal-host',
    })
    expect(badOrigin(req)).toBeNull()
  })

  it('allows same-origin requests matched via host header', () => {
    const req = makeRequest({
      origin: 'https://my-app.example.com',
      host: 'my-app.example.com',
    })
    expect(badOrigin(req)).toBeNull()
  })

  it('allows cross-origin requests that match NEXT_PUBLIC_SITE_URL allowlist', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://canonical.example.com')
    const req = makeRequest({
      origin: 'https://canonical.example.com',
      'x-forwarded-host': 'deployment.example.com',
    })
    expect(badOrigin(req)).toBeNull()
  })

  it('rejects genuine cross-site requests (Origin not self, not allowlisted)', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://canonical.example.com')
    const req = makeRequest({
      origin: 'https://evil.attacker.com',
      'x-forwarded-host': 'deployment.example.com',
    })
    const res = badOrigin(req)
    expect(res).not.toBeNull()
    expect(res?.status).toBe(403)
  })

  it('rejects malformed Origin header', () => {
    const req = makeRequest({ origin: 'not a url', host: 'my-app.example.com' })
    const res = badOrigin(req)
    expect(res).not.toBeNull()
    expect(res?.status).toBe(403)
  })
})
