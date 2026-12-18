import { eq } from 'drizzle-orm'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getDb } from '@/db'
import { productEvents, products } from '@/db/schema'
import { checkRateLimit, getClientIpFromRequest } from '@/server/rate-limit'
import type { RateLimitRule } from '@/server/rate-limit'
import {
  jsonError,
  jsonSuccess,
  methodNotAllowed,
  optionsResponse,
  parseProductId,
  readJsonBody,
} from '@/server/product-api'

const ALLOW = 'POST, OPTIONS'
const methodNotAllowedHandler = () => methodNotAllowed(ALLOW)

/** Batas wajar per IP: satu pengunjung jarang membuka lebih dari 60 produk per menit. */
const EVENT_RATE_LIMIT: RateLimitRule = { limit: 60, windowMs: 60_000 }

/**
 * Catat minat pengunjung (tanpa data pribadi) untuk rekomendasi "Sering dicari bersama".
 * Dipanggil otomatis oleh halaman detail produk; tidak butuh login.
 */
const productEventSchema = z
  .object({
    event_type: z.enum(['click', 'rent', 'buy']),
    session_id: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{8,64}$/),
  })
  .strict()

export const Route = createFileRoute('/api/v1/products/$id/events')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const limit = checkRateLimit(
          `products:events:${getClientIpFromRequest(request)}`,
          EVENT_RATE_LIMIT,
        )
        if (!limit.ok) {
          return jsonError(
            'Terlalu banyak permintaan. Coba lagi nanti.',
            429,
            null,
            {
              'Retry-After': String(limit.retryAfterSeconds),
            },
          )
        }

        const productId = parseProductId(params.id)
        if (!productId) return jsonError('ID produk tidak valid.', 400)

        const body = await readJsonBody(request)
        if ('response' in body) return body.response

        const parsed = productEventSchema.safeParse(body.value)
        if (!parsed.success) {
          return jsonError(
            'Data event tidak valid.',
            422,
            parsed.error.flatten(),
          )
        }

        try {
          const db = getDb()
          const exists = await db
            .select({ id: products.id })
            .from(products)
            .where(eq(products.id, productId))
            .limit(1)
          if (!exists.at(0)) return jsonError('Produk tidak ditemukan.', 404)

          await db.insert(productEvents).values({
            productId,
            eventType: parsed.data.event_type,
            sessionId: parsed.data.session_id,
          })

          return jsonSuccess(null, 'Event recorded', 201)
        } catch (error) {
          console.error('[POST /api/v1/products/:id/events]', error)
          return jsonError('Gagal mencatat event.', 500)
        }
      },
      GET: methodNotAllowedHandler,
      PUT: methodNotAllowedHandler,
      PATCH: methodNotAllowedHandler,
      DELETE: methodNotAllowedHandler,
      OPTIONS: () => optionsResponse(ALLOW),
    },
  },
})
