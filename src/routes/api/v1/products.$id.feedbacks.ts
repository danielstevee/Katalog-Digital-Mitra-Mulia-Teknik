import { desc, eq } from 'drizzle-orm'
import { createFileRoute } from '@tanstack/react-router'

import { getDb } from '@/db'
import { feedback, feedbackInvites, products } from '@/db/schema'
import { jsonError, jsonSuccess, parseProductId } from '@/server/product-api'

export const Route = createFileRoute('/api/v1/products/$id/feedbacks')({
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

          if (!sourceRows.at(0)) {
            return jsonError('Produk tidak ditemukan.', 404)
          }

          const rows = await db
            .select({
              id: feedback.id,
              customerName: feedback.customerName,
              category: feedback.category,
              rating: feedback.rating,
              message: feedback.message,
              createdAt: feedback.createdAt,
            })
            .from(feedback)
            .innerJoin(
              feedbackInvites,
              eq(feedback.inviteId, feedbackInvites.id),
            )
            .where(eq(feedbackInvites.productId, productId))
            .orderBy(desc(feedback.createdAt), desc(feedback.id))

          return jsonSuccess(
            rows.map((row) => ({
              id: row.id,
              customer_name: row.customerName,
              category: row.category,
              rating: row.rating,
              message: row.message,
              created_at: row.createdAt.toISOString(),
            })),
            'Product feedbacks retrieved successfully',
          )
        } catch (error) {
          console.error('[GET /api/v1/products/:id/feedbacks]', error)
          return jsonError('Gagal mengambil ulasan produk.', 500)
        }
      },
    },
  },
})
