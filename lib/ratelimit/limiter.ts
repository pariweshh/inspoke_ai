/**
 * Simple in-memory fixed-window rate limiter for v1 (single instance).
 * Keyed by something stable per caller, e.g. `${orgId}:${userId}:${bucket}`.
 * Not durable across restarts or multiple instances — adequate for v1 per
 * BUILD.md ("a simple counter is sufficient for v1"). Swap for Redis later.
 */
const WINDOW_MS = 60_000
const DEFAULT_MAX = 30

interface Counter {
  count: number
  resetAt: number
}

export interface RateLimitResult {
  ok: boolean
  remaining: number
  resetAt: number
}

const buckets = new Map<string, Counter>()

export function rateLimit(key: string, max = DEFAULT_MAX, windowMs = WINDOW_MS): RateLimitResult {
  const now = Date.now()
  const existing = buckets.get(key)

  if (!existing || now >= existing.resetAt) {
    const fresh: Counter = { count: 1, resetAt: now + windowMs }
    buckets.set(key, fresh)
    return { ok: true, remaining: max - 1, resetAt: fresh.resetAt }
  }

  if (existing.count >= max) {
    return { ok: false, remaining: 0, resetAt: existing.resetAt }
  }

  // Immutable update: replace with a new counter object, never mutate in place.
  const updated: Counter = { count: existing.count + 1, resetAt: existing.resetAt }
  buckets.set(key, updated)
  return { ok: true, remaining: max - updated.count, resetAt: updated.resetAt }
}
