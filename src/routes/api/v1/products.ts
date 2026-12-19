import { and, asc, eq, ilike, or } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'
import { createFileRoute } from '@tanstack/react-router'

import { getDb } from '@/db'
import { products } from '@/db/schema'
import {
  checkRateLimit,
  getClientIpFromRequest,
  WRITE_RATE_LIMIT,
} from '@/server/rate-limit'
import {
  createProductSchema,
  databaseErrorResponse,
  jsonError,
  jsonSuccess,
  methodNotAllowed,
  notifyCatalogChanged,
  optionsResponse,
  readJsonBody,
  requireAdminAuth,
  toProductDto,
} from '@/server/product-api'

const ALLOW = 'GET, HEAD, POST, OPTIONS'
const methodNotAllowedHandler = () => methodNotAllowed(ALLOW)

export const Route = createFileRoute('/api/v1/products')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const db = getDb()
          const url = new URL(request.url)
          const category = url.searchParams.get('category')?.trim()
          const query = url.searchParams.get('q')?.trim()
          const conditions: SQL[] = []

          if (category) conditions.push(eq(products.category, category))
          if (query) {
            const pattern = `%${query.replaceAll('%', '\\%').replaceAll('_', '\\_')}%`
            conditions.push(
              or(
                ilike(products.name, pattern),
                ilike(products.description, pattern),
                ilike(products.category, pattern),
              )!,
            )
          }

          const rows = await db
            .select()
            .from(products)
            .where(conditions.length ? and(...conditions) : undefined)
            .orderBy(asc(products.id))

          return jsonSuccess(
            rows.map(toProductDto),
            'Products retrieved successfully',
          )
        } catch (error) {
          return databaseErrorResponse(
            '[GET /api/v1/products]',
            error,
            'Gagal mengambil data produk.',
          )
        }
      },

      POST: async ({ request }) => {
        const authError = await requireAdminAuth(request)
        if (authError) return authError

        const limit = checkRateLimit(
          `products:write:${getClientIpFromRequest(request)}`,
          WRITE_RATE_LIMIT,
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

        const body = await readJsonBody(request)
        if ('response' in body) return body.response

        const parsed = createProductSchema.safeParse(body.value)
        if (!parsed.success) {
          return jsonError(
            'Data produk tidak valid.',
            422,
            parsed.error.flatten(),
          )
        }

        try {
          const db = getDb()
          const createdRows = await db
            .insert(products)
            .values({
              name: parsed.data.name,
              description: parsed.data.description,
              category: parsed.data.category,
              price: parsed.data.price,
              imageUrl: parsed.data.image_url,
            })
            .returning()
          const created = createdRows.at(0)

          if (!created) return jsonError('Produk gagal dibuat.', 500)
          await notifyCatalogChanged()

          return jsonSuccess(
            toProductDto(created),
            'Product created successfully',
            201,
          )
        } catch (error) {
          return databaseErrorResponse(
            '[POST /api/v1/products]',
            error,
            'Gagal menyimpan produk.',
          )
        }
      },

      PUT: methodNotAllowedHandler,
      PATCH: methodNotAllowedHandler,
      DELETE: methodNotAllowedHandler,
      OPTIONS: () => optionsResponse(ALLOW),
    },
  },
})
