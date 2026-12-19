export interface RateLimitRule {
  limit: number
  windowMs: number
}

interface RateLimitEntry {
  count: number
  resetAt: number
}

const buckets = new Map<string, RateLimitEntry>()
const MAX_BUCKETS = 2000

export type RateLimitResult =
  { ok: true; remaining: number } | { ok: false; retryAfterSeconds: number }

function pruneBuckets(now: number): void {
  if (buckets.size <= MAX_BUCKETS) return
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key)
  }
}

export function checkRateLimit(
  key: string,
  rule: RateLimitRule,
  now = Date.now(),
): RateLimitResult {
  pruneBuckets(now)
  const entry = buckets.get(key)

  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + rule.windowMs })
    return { ok: true, remaining: rule.limit - 1 }
  }

  if (entry.count >= rule.limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    }
  }

  entry.count += 1
  return { ok: true, remaining: rule.limit - entry.count }
}

export function getClientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim()
    if (firstIp) return firstIp
  }
  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  return 'unknown'
}

/** Ambil IP klien dari konteks request server function. */
export async function getClientIp(): Promise<string> {
  try {
    const { getRequest } = await import('@tanstack/react-start/server')
    return getClientIpFromRequest(getRequest())
  } catch {
    return 'unknown'
  }
}

export const WRITE_RATE_LIMIT: RateLimitRule = {
  limit: 30,
  windowMs: 60 * 1000,
}

export const REVIEW_SUBMIT_RATE_LIMIT: RateLimitRule = {
  limit: 10,
  windowMs: 10 * 60 * 1000,
}

export const AI_RATE_LIMIT: RateLimitRule = {
  limit: 60,
  windowMs: 60 * 1000,
}
