import { createServerFn } from '@tanstack/react-start'

import type { Product, ProductFeedback, RecommendedProduct } from './types'

export interface ProductDetailData {
  product: Product
  recommendations: RecommendedProduct[]
  feedbacks: ProductFeedback[]
}

export const getProductDetailFn = createServerFn({ method: 'GET' })
  .validator((id: number) => id)
  .handler(async ({ data: productId }): Promise<ProductDetailData | null> => {
    if (!Number.isSafeInteger(productId) || productId < 1) return null

    const [{ asc, desc, eq }, { getDb }, schema, { toProductDto }] =
      await Promise.all([
        import('drizzle-orm'),
        import('@/db'),
        import('@/db/schema'),
        import('@/server/product-api'),
      ])

    const db = getDb()
    const productRows = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, productId))
      .limit(1)
    const product = productRows.at(0)

    if (!product) return null

    const [recommendationsResult, feedbacksResult] = await Promise.allSettled(
      [
        db
          .select({
            rank: schema.productRecommendations.rank,
            score: schema.productRecommendations.score,
            reason: schema.productRecommendations.reason,
            product: schema.products,
          })
          .from(schema.productRecommendations)
          .innerJoin(
            schema.products,
            eq(
              schema.productRecommendations.recommendedProductId,
              schema.products.id,
            ),
          )
          .where(eq(schema.productRecommendations.productId, productId))
          .orderBy(asc(schema.productRecommendations.rank)),

        db
          .select({
            id: schema.feedback.id,
            customerName: schema.feedback.customerName,
            category: schema.feedback.category,
            rating: schema.feedback.rating,
            message: schema.feedback.message,
            createdAt: schema.feedback.createdAt,
          })
          .from(schema.feedback)
          .innerJoin(
            schema.feedbackInvites,
            eq(schema.feedback.inviteId, schema.feedbackInvites.id),
          )
          .where(eq(schema.feedbackInvites.productId, productId))
          .orderBy(desc(schema.feedback.createdAt), desc(schema.feedback.id)),
      ],
    )

    if (recommendationsResult.status === 'rejected') {
      console.warn(
        '[product-detail] Gagal memuat rekomendasi:',
        recommendationsResult.reason,
      )
    }

    if (feedbacksResult.status === 'rejected') {
      console.warn(
        '[product-detail] Gagal memuat ulasan:',
        feedbacksResult.reason,
      )
    }

    const recommendations: RecommendedProduct[] =
      recommendationsResult.status === 'fulfilled'
        ? recommendationsResult.value.map((row) => ({
            ...toProductDto(row.product),
            rank: row.rank,
            score: row.score,
            reason: row.reason,
          }))
        : []

    const feedbacks: ProductFeedback[] =
      feedbacksResult.status === 'fulfilled'
        ? feedbacksResult.value.map((row) => ({
            id: row.id,
            customer_name: row.customerName,
            category: row.category,
            rating: row.rating,
            message: row.message,
            created_at: row.createdAt.toISOString(),
          }))
        : []

    return {
      product: toProductDto(product),
      recommendations,
      feedbacks,
    }
  })
