import { eq } from 'drizzle-orm'
import { createFileRoute } from '@tanstack/react-router'

import { getDb } from '@/db'
import { products } from '@/db/schema'
import {
  checkRateLimit,
  getClientIpFromRequest,
  WRITE_RATE_LIMIT,
} from '@/server/rate-limit'
import {
  databaseErrorResponse,
  jsonError,
  jsonSuccess,
  methodNotAllowed,
  notifyCatalogChanged,
  optionsResponse,
  parseProductId,
  readJsonBody,
  requireAdminAuth,
  toProductDto,
  updateProductSchema,
} from '@/server/product-api'

const ALLOW = 'DELETE, GET, HEAD, PATCH, OPTIONS'
const methodNotAllowedHandler = () => methodNotAllowed(ALLOW)

export const Route = createFileRoute('/api/v1/products/$id')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const id = parseProductId(params.id)
        if (!id) return jsonError('ID produk tidak valid.', 400)

        try {
          const db = getDb()
          const productRows = await db
            .select()
            .from(products)
            .where(eq(products.id, id))
            .limit(1)
          const product = productRows.at(0)

          if (!product) return jsonError('Produk tidak ditemukan.', 404)
          return jsonSuccess(
            toProductDto(product),
            'Product retrieved successfully',
          )
        } catch (error) {
          return databaseErrorResponse(
            '[GET /api/v1/products/:id]',
            error,
            'Gagal mengambil detail produk.',
          )
        }
      },

      PATCH: async ({ request, params }) => {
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

        const id = parseProductId(params.id)
        if (!id) return jsonError('ID produk tidak valid.', 400)

        const body = await readJsonBody(request)
        if ('response' in body) return body.response

        const parsed = updateProductSchema.safeParse(body.value)
        if (!parsed.success) {
          return jsonError(
            'Data perubahan produk tidak valid.',
            422,
            parsed.error.flatten(),
          )
        }

        try {
          const db = getDb()
          const patch = parsed.data
          const values: Partial<typeof products.$inferInsert> = {
            updatedAt: new Date(),
          }
          if (patch.name !== undefined) values.name = patch.name
          if (patch.description !== undefined)
            values.description = patch.description
          if (patch.category !== undefined) values.category = patch.category
          if (patch.price !== undefined) values.price = patch.price
          if (patch.image_url !== undefined) values.imageUrl = patch.image_url

          const updatedRows = await db
            .update(products)
            .set(values)
            .where(eq(products.id, id))
            .returning()
          const updated = updatedRows.at(0)

          if (!updated) return jsonError('Produk tidak ditemukan.', 404)
          await notifyCatalogChanged()

          return jsonSuccess(
            toProductDto(updated),
            'Product updated successfully',
          )
        } catch (error) {
          return databaseErrorResponse(
            '[PATCH /api/v1/products/:id]',
            error,
            'Gagal memperbarui produk.',
          )
        }
      },

      DELETE: async ({ request, params }) => {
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

        const id = parseProductId(params.id)
        if (!id) return jsonError('ID produk tidak valid.', 400)

        try {
          const db = getDb()
          const deletedRows = await db
            .delete(products)
            .where(eq(products.id, id))
            .returning({ id: products.id })
          const deleted = deletedRows.at(0)

          if (!deleted) return jsonError('Produk tidak ditemukan.', 404)
          // Recommendations and product events are removed by FK ON DELETE CASCADE.
          await notifyCatalogChanged()

          return jsonSuccess(deleted, 'Product deleted successfully')
        } catch (error) {
          return databaseErrorResponse(
            '[DELETE /api/v1/products/:id]',
            error,
            'Gagal menghapus produk.',
          )
        }
      },

      POST: methodNotAllowedHandler,
      PUT: methodNotAllowedHandler,
      OPTIONS: () => optionsResponse(ALLOW),
    },
  },
})
