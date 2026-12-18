import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'

import { and, asc, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'

import { getDb } from '@/db'
import { adminSessions, pin } from '@/db/schema'

const SCRYPT_PREFIX = 'scrypt'
const SCRYPT_KEY_LENGTH = 64
const MAX_FAILED_ATTEMPTS = 10
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const LAST_USED_TOUCH_INTERVAL_MS = 5 * 60 * 1000

export const pinLoginSchema = z
  .object({
    pin: z
      .string()
      .trim()
      .min(1, 'PIN wajib diisi.')
      .max(64, 'PIN maksimal 64 karakter.'),
  })
  .strict()

export const sessionTokenSchema = z
  .object({
    sessionToken: z.string().trim().min(1, 'Token sesi wajib diisi.').max(256),
  })
  .strict()

export type AdminAuthResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string }

interface RateLimitEntry {
  attempts: number
  resetAt: number
}

const failedLoginAttempts = new Map<string, RateLimitEntry>()

function pruneRateLimits(now: number): void {
  if (failedLoginAttempts.size <= 500) return
  for (const [key, entry] of failedLoginAttempts) {
    if (entry.resetAt <= now) {
      failedLoginAttempts.delete(key)
    }
  }
}

function isRateLimited(clientKey: string, now = Date.now()): boolean {
  const entry = failedLoginAttempts.get(clientKey)
  if (!entry) return false
  if (entry.resetAt <= now) {
    failedLoginAttempts.delete(clientKey)
    return false
  }
  return entry.attempts >= MAX_FAILED_ATTEMPTS
}

function recordFailedAttempt(clientKey: string, now = Date.now()): void {
  pruneRateLimits(now)
  const entry = failedLoginAttempts.get(clientKey)
  if (!entry || entry.resetAt <= now) {
    failedLoginAttempts.set(clientKey, {
      attempts: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    })
    return
  }
  entry.attempts += 1
}

function clearFailedAttempts(clientKey: string): void {
  failedLoginAttempts.delete(clientKey)
}

export function getClientRateLimitKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim()
    if (firstIp) return firstIp
  }
  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  return 'unknown'
}

export function hashPin(rawPin: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(rawPin, salt, SCRYPT_KEY_LENGTH).toString('hex')
  return `${SCRYPT_PREFIX}:${salt}:${derived}`
}

export function verifyStoredPin(
  candidate: string,
  stored: string,
): { matched: boolean; needsRehash: boolean } {
  if (stored.startsWith(`${SCRYPT_PREFIX}:`)) {
    const parts = stored.split(':')
    if (parts.length !== 3) return { matched: false, needsRehash: false }
    const [, salt, hashHex] = parts
    if (!salt || !hashHex || hashHex.length % 2 !== 0) {
      return { matched: false, needsRehash: false }
    }
    if (!/^[0-9a-f]+$/i.test(hashHex)) {
      return { matched: false, needsRehash: false }
    }

    const expected = Buffer.from(hashHex, 'hex')
    const derived = scryptSync(candidate, salt, expected.length)
    const matched =
      expected.length === derived.length && timingSafeEqual(expected, derived)
    return { matched, needsRehash: false }
  }

  // Fallback for PIN values entered directly in the database table.
  const candidateDigest = createHash('sha256').update(candidate).digest()
  const storedDigest = createHash('sha256').update(stored).digest()
  const matched =
    timingSafeEqual(candidateDigest, storedDigest) && candidate === stored
  return { matched, needsRehash: matched }
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function generateSessionToken(): string {
  return randomBytes(32).toString('hex')
}

export async function loginWithPinInDb(
  rawPin: string,
  clientKey: string,
): Promise<AdminAuthResult<{ sessionToken: string }>> {
  if (isRateLimited(clientKey)) {
    return {
      ok: false,
      status: 429,
      message:
        'Terlalu banyak percobaan PIN gagal. Tunggu beberapa menit lalu coba lagi.',
    }
  }

  const candidate = rawPin.trim()
  if (!candidate) {
    return { ok: false, status: 422, message: 'PIN wajib diisi.' }
  }

  try {
    const db = getDb()
    const rows = await db.select().from(pin).orderBy(asc(pin.id))

    if (rows.length === 0) {
      return {
        ok: false,
        status: 503,
        message: 'PIN admin belum dikonfigurasi pada tabel pin di database.',
      }
    }

    let matchedRow: (typeof rows)[number] | null = null
    let needsRehash = false

    for (const row of rows) {
      const result = verifyStoredPin(candidate, row.pin)
      if (result.matched && !matchedRow) {
        matchedRow = row
        needsRehash = result.needsRehash
      }
    }

    if (!matchedRow) {
      recordFailedAttempt(clientKey)
      return {
        ok: false,
        status: 401,
        message: 'PIN tidak valid. Periksa kembali PIN admin Anda.',
      }
    }

    clearFailedAttempts(clientKey)

    if (needsRehash) {
      await db
        .update(pin)
        .set({ pin: hashPin(candidate), updatedAt: new Date() })
        .where(eq(pin.id, matchedRow.id))
    }

    const sessionToken = generateSessionToken()
    const tokenHash = hashSessionToken(sessionToken)

    await db.insert(adminSessions).values({
      pinId: matchedRow.id,
      tokenHash,
    })

    return {
      ok: true,
      data: { sessionToken },
    }
  } catch (error) {
    console.error('[loginWithPinInDb]', error)
    return {
      ok: false,
      status: 500,
      message: 'Gagal memverifikasi PIN ke database. Silakan coba lagi.',
    }
  }
}

export async function verifyAdminSessionInDb(
  rawToken: string,
): Promise<AdminAuthResult<{ valid: true }>> {
  const token = rawToken.trim()
  if (token.length < 16 || token.length > 256) {
    return {
      ok: false,
      status: 401,
      message: 'Sesi admin tidak valid.',
    }
  }

  try {
    const db = getDb()
    const tokenHash = hashSessionToken(token)
    const rows = await db
      .select({
        id: adminSessions.id,
        lastUsedAt: adminSessions.lastUsedAt,
      })
      .from(adminSessions)
      .innerJoin(pin, eq(adminSessions.pinId, pin.id))
      .where(
        and(
          eq(adminSessions.tokenHash, tokenHash),
          isNull(adminSessions.revokedAt),
        ),
      )
      .limit(1)

    const session = rows.at(0)
    if (!session) {
      return {
        ok: false,
        status: 401,
        message: 'Sesi admin tidak valid atau sudah berakhir.',
      }
    }

    const now = new Date()
    if (
      now.getTime() - session.lastUsedAt.getTime() >=
      LAST_USED_TOUCH_INTERVAL_MS
    ) {
      await db
        .update(adminSessions)
        .set({ lastUsedAt: now })
        .where(eq(adminSessions.id, session.id))
    }

    return {
      ok: true,
      data: { valid: true },
    }
  } catch (error) {
    console.error('[verifyAdminSessionInDb]', error)
    return {
      ok: false,
      status: 500,
      message: 'Gagal memvalidasi sesi admin ke database.',
    }
  }
}

export async function revokeAdminSessionInDb(
  rawToken: string,
): Promise<AdminAuthResult<{ revoked: true }>> {
  const token = rawToken.trim()
  if (token.length < 16 || token.length > 256) {
    return { ok: true, data: { revoked: true } }
  }

  try {
    const db = getDb()
    const tokenHash = hashSessionToken(token)
    await db
      .update(adminSessions)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(adminSessions.tokenHash, tokenHash),
          isNull(adminSessions.revokedAt),
        ),
      )

    return { ok: true, data: { revoked: true } }
  } catch (error) {
    console.error('[revokeAdminSessionInDb]', error)
    return {
      ok: false,
      status: 500,
      message: 'Gagal mengakhiri sesi admin.',
    }
  }
}
