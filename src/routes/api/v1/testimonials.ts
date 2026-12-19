import { and, count, desc, eq, isNotNull } from 'drizzle-orm'
import { createFileRoute } from '@tanstack/react-router'

import { getDb } from '@/db'
import { feedback, feedbackInvites } from '@/db/schema'
import {
  databaseErrorResponse,
  jsonError,
  jsonSuccess,
  methodNotAllowed,
  optionsResponse,
} from '@/server/product-api'

const ALLOW = 'GET, HEAD, OPTIONS'
const DEFAULT_LIMIT = 60
const MAX_LIMIT = 60
const methodNotAllowedHandler = () => methodNotAllowed(ALLOW)

export const Route = createFileRoute('/api/v1/testimonials')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const rawLimit = url.searchParams.get('limit')
        const rawRating = url.searchParams.get('rating')
        const limit = rawLimit === null ? DEFAULT_LIMIT : Number(rawLimit)
        const rating = rawRating === null ? null : Number(rawRating)

        if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
          return jsonError(
            `Parameter limit harus berupa bilangan 1–${MAX_LIMIT}.`,
            400,
          )
        }

        if (
          rating !== null &&
          (!Number.isInteger(rating) || rating < 1 || rating > 5)
        ) {
          return jsonError('Parameter rating harus berupa bilangan 1–5.', 400)
        }

        try {
          const db = getDb()
          const publicFeedbackConditions = [
            isNotNull(feedback.inviteId),
            isNotNull(feedbackInvites.usedAt),
          ]

          const listConditions = [...publicFeedbackConditions]
          if (rating !== null) {
            listConditions.push(eq(feedback.rating, rating))
          }

          const rows = await db
            .select({
              id: feedback.id,
              customerName: feedback.customerName,
              category: feedback.category,
              itemName: feedback.itemName,
              rating: feedback.rating,
              message: feedback.message,
              createdAt: feedback.createdAt,
            })
            .from(feedback)
            .innerJoin(
              feedbackInvites,
              eq(feedback.inviteId, feedbackInvites.id),
            )
            .where(and(...listConditions))
            .orderBy(desc(feedback.createdAt), desc(feedback.id))
            .limit(limit)

          const distributionRows = await db
            .select({
              rating: feedback.rating,
              total: count(),
            })
            .from(feedback)
            .innerJoin(
              feedbackInvites,
              eq(feedback.inviteId, feedbackInvites.id),
            )
            .where(and(...publicFeedbackConditions))
            .groupBy(feedback.rating)

          const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
            1: 0,
            2: 0,
            3: 0,
            4: 0,
            5: 0,
          }

          let total = 0
          let ratingSum = 0

          for (const row of distributionRows) {
            const countForRating = Number(row.total)
            const level = row.rating as 1 | 2 | 3 | 4 | 5
            distribution[level] = countForRating
            total += countForRating
            ratingSum += level * countForRating
          }

          return jsonSuccess(
            {
              items: rows.map((row) => ({
                id: row.id,
                customer_name: row.customerName,
                category: row.category,
                item_name: row.itemName,
                rating: row.rating,
                message: row.message,
                created_at: row.createdAt.toISOString(),
                verified: true as const,
              })),
              summary: {
                total,
                average: total > 0 ? Number((ratingSum / total).toFixed(2)) : 0,
                distribution,
              },
              pagination: {
                limit,
                returned: rows.length,
              },
            },
            'Public testimonials retrieved successfully',
          )
        } catch (error) {
          return databaseErrorResponse(
            '[GET /api/v1/testimonials]',
            error,
            'Gagal mengambil testimonial pelanggan.',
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
