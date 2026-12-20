import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'

import {
  hasProductImageExtension,
  PRODUCT_IMAGE_URL_ERROR,
} from '@/features/products/lib/image-rules'
import { verifyAdminSessionInDb } from '@/server/admin-auth'

const imageUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((value) => {
    try {
      const url = new URL(value)
      return (
        ['http:', 'https:'].includes(url.protocol) &&
        hasProductImageExtension(url.pathname)
      )
    } catch {
      return false
    }
  }, PRODUCT_IMAGE_URL_ERROR)

export const createProductSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(3000),
    category: z.string().trim().min(1).max(100),
    price: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable(),
    image_url: imageUrlSchema,
  })
  .strict()

export const updateProductSchema = createProductSchema
  .extend({
    image_url: imageUrlSchema.nullable(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Minimal satu field harus diubah.',
  })

export type ProductInputPayload = z.infer<typeof createProductSchema>
export type ProductPatchPayload = z.infer<typeof updateProductSchema>

export function jsonSuccess<T>(
  data: T,
  message: string,
  status = 200,
): Response {
  return Response.json({ success: true, message, data }, { status })
}

export function jsonError(
  message: string,
  status: number,
  errors: unknown = null,
  headers?: HeadersInit,
): Response {
  return Response.json({ success: false, message, errors }, { status, headers })
}

export function methodNotAllowed(allow: string): Response {
  return jsonError(
    'Metode request tidak diizinkan untuk endpoint ini.',
    405,
    null,
    { Allow: allow },
  )
}

export function optionsResponse(allow: string): Response {
  return new Response(null, { status: 204, headers: { Allow: allow } })
}

const SERVICE_UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EPIPE',
  'CONNECT_TIMEOUT',
  'CONNECTION_TIMEOUT',
  'CONNECTION_CLOSED',
  'CONNECTION_ENDED',
  'CONNECTION_DESTROYED',
  '57P01',
  '57P02',
  '57P03',
  '53300',
])

export const SERVICE_UNAVAILABLE_MESSAGE =
  'Layanan sedang tidak tersedia. Database belum bisa dihubungi — coba lagi beberapa saat lagi.'

/** Recognise network/database outage errors that should map to HTTP 503. */
export function isServiceUnavailable(error: unknown): boolean {
  const pending: unknown[] = [error]
  const seen = new Set<unknown>()

  while (pending.length > 0) {
    const current = pending.pop()
    if (!current || typeof current !== 'object' || seen.has(current)) continue
    seen.add(current)

    const candidate = current as {
      code?: unknown
      message?: unknown
      cause?: unknown
      errors?: unknown
    }

    if (
      typeof candidate.code === 'string' &&
      SERVICE_UNAVAILABLE_CODES.has(candidate.code)
    ) {
      return true
    }

    if (typeof candidate.message === 'string') {
      const message = candidate.message.toLowerCase()
      if (
        message.includes('database_url belum') ||
        message.includes('socket hang up') ||
        message.includes('connection terminated') ||
        message.includes('getaddrinfo') ||
        message.includes('timeout')
      ) {
        return true
      }
    }

    if (candidate.cause) pending.push(candidate.cause)
    if (Array.isArray(candidate.errors)) pending.push(...candidate.errors)
  }

  return false
}

export function databaseErrorResponse(
  context: string,
  error: unknown,
  fallbackMessage: string,
): Response {
  console.error(context, error)
  if (isServiceUnavailable(error)) {
    return jsonError(SERVICE_UNAVAILABLE_MESSAGE, 503)
  }
  return jsonError(fallbackMessage, 500)
}

/** Protect all product write operations with the server-side admin secret. */
export function requireAdminSecret(request: Request): Response | null {
  const expected = process.env.FEEDBACK_ADMIN_SECRET
  if (!expected) {
    return jsonError(
      'FEEDBACK_ADMIN_SECRET belum dikonfigurasi pada environment server.',
      503,
    )
  }

  const supplied = request.headers.get('x-admin-secret') ?? ''
  const expectedBuffer = Buffer.from(expected)
  const suppliedBuffer = Buffer.from(supplied)
  const valid =
    expectedBuffer.length === suppliedBuffer.length &&
    timingSafeEqual(expectedBuffer, suppliedBuffer)

  return valid ? null : jsonError('Autentikasi admin tidak valid.', 401)
}

function extractAdminSessionToken(request: Request): string | null {
  const authorization = request.headers.get('authorization')?.trim()
  if (authorization && /^Bearer\s+/i.test(authorization)) {
    const token = authorization.replace(/^Bearer\s+/i, '').trim()
    if (token) return token
  }
  const headerToken = request.headers.get('x-admin-session')?.trim()
  return headerToken || null
}

/**
 * Protect product write operations via either an active DB-backed admin PIN
 * session (`Authorization: Bearer <token>` / `X-Admin-Session`) or the legacy
 * `X-Admin-Secret` header for server/script callers.
 */
export async function requireAdminAuth(
  request: Request,
): Promise<Response | null> {
  const sessionToken = extractAdminSessionToken(request)
  if (sessionToken) {
    const result = await verifyAdminSessionInDb(sessionToken)
    return result.ok ? null : jsonError(result.message, result.status)
  }

  if (request.headers.has('x-admin-secret')) {
    return requireAdminSecret(request)
  }

  return jsonError('Autentikasi admin tidak valid.', 401)
}

export function parseProductId(value: string): number | null {
  if (!/^\d+$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export async function readJsonBody(
  request: Request,
): Promise<{ value: unknown } | { response: Response }> {
  const mediaType = (request.headers.get('content-type') ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase()
  if (mediaType !== 'application/json' && !mediaType.endsWith('+json')) {
    return {
      response: jsonError('Content-Type request harus application/json.', 415),
    }
  }

  try {
    return { value: await request.json() }
  } catch {
    return {
      response: jsonError('Body request harus berupa JSON yang valid.', 400),
    }
  }
}

export function toProductDto(product: {
  id: number
  name: string
  description: string
  category: string
  price: number | null
  imageUrl: string | null
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    category: product.category,
    price: product.price,
    image_url: product.imageUrl,
    created_at: product.createdAt.toISOString(),
    updated_at: product.updatedAt.toISOString(),
  }
}

/** Reindex failures must not undo a successful database write. */
export async function notifyAiReindex(): Promise<void> {
  const configuredBase = process.env.AI_BASE_URL?.trim()
  if (!configuredBase) return

  const base = configuredBase.replace(/\/+$/, '')
  const endpoint = base.endsWith('/api/v1')
    ? `${base}/ai/reindex`
    : `${base}/api/v1/ai/reindex`

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.FEEDBACK_ADMIN_SECRET
          ? { 'X-Admin-Secret': process.env.FEEDBACK_ADMIN_SECRET }
          : {}),
      },
      body: JSON.stringify({ source: 'product_catalog' }),
      signal: AbortSignal.timeout(8000),
    })

    if (!response.ok) {
      console.warn(`[product-api] AI reindex returned HTTP ${response.status}.`)
    }
  } catch (error) {
    console.warn('[product-api] AI reindex could not be reached:', error)
  }
}

/**
 * Minta layanan rekomendasi Data Science menulis ulang tabel product_recommendations,
 * agar produk baru langsung punya "Produk Relevan" dan produk yang dihapus tidak
 * meninggalkan slot kosong. Kegagalan tidak membatalkan perubahan di database.
 */
export async function notifyRecommendationSync(): Promise<void> {
  const configuredBase = process.env.DS_REC_BASE_URL?.trim()
  if (!configuredBase) return

  const base = configuredBase.replace(/\/+$/, '')
  const endpoint = base.endsWith('/api/v1')
    ? `${base}/ds/recommendations/sync`
    : `${base}/api/v1/ds/recommendations/sync`

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: process.env.FEEDBACK_ADMIN_SECRET
        ? { 'X-Admin-Secret': process.env.FEEDBACK_ADMIN_SECRET }
        : {},
      signal: AbortSignal.timeout(30_000),
    })

    if (!response.ok) {
      console.warn(
        `[product-api] Recommendation sync returned HTTP ${response.status}.`,
      )
    }
  } catch (error) {
    console.warn(
      '[product-api] Recommendation sync could not be reached:',
      error,
    )
  }
}

/** Dipanggil setelah produk dibuat, diubah, atau dihapus. */
export async function notifyCatalogChanged(): Promise<void> {
  await Promise.all([notifyAiReindex(), notifyRecommendationSync()])
}
