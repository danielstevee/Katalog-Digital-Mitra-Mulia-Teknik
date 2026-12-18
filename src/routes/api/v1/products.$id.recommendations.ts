import { asc, eq } from 'drizzle-orm'
import { createFileRoute } from '@tanstack/react-router'

import { getDb } from '@/db'
import { productRecommendations, products } from '@/db/schema'
import {
  databaseErrorResponse,
  jsonError,
  jsonSuccess,
  methodNotAllowed,
  optionsResponse,
  parseProductId,
  toProductDto,
} from '@/server/product-api'

const ALLOW = 'GET, HEAD, OPTIONS'
const methodNotAllowedHandler = () => methodNotAllowed(ALLOW)

export const Route = createFileRoute('/api/v1/products/$id/recommendations')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const productId = parseProductId(params.id)
        if (!productId) return jsonError('ID produk tidak valid.', 400)

        try {
          const db = getDb()
          const sourceRows = await db
            .select({ id: products.id })
            .from(products)
            .where(eq(products.id, productId))
            .limit(1)
          const source = sourceRows.at(0)

          if (!source) return jsonError('Produk tidak ditemukan.', 404)

          const rows = await db
            .select({
              rank: productRecommendations.rank,
              score: productRecommendations.score,
              reason: productRecommendations.reason,
              product: products,
            })
            .from(productRecommendations)
            .innerJoin(
              products,
              eq(productRecommendations.recommendedProductId, products.id),
            )
            .where(eq(productRecommendations.productId, productId))
            .orderBy(asc(productRecommendations.rank))

          return jsonSuccess(
            rows.map((row) => ({
              ...toProductDto(row.product),
              rank: row.rank,
              score: row.score,
              reason: row.reason,
            })),
            'Product recommendations retrieved successfully',
          )
        } catch (error) {
          return databaseErrorResponse(
            '[GET /api/v1/products/:id/recommendations]',
            error,
            'Gagal mengambil rekomendasi produk.',
          )
        }
      },

      POST: methodNotAllowedHandler,
      PUT: methodNotAllowedHandler,
      PATCH: methodNotAllowedHandler,
      DELETE: methodNotAllowedHandler,
      OPTIONS: () => optionsResponse(ALLOW),
    },
  },
})
