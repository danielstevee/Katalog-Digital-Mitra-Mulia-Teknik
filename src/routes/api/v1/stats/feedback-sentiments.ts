import { count, desc, eq } from 'drizzle-orm'
import { createFileRoute } from '@tanstack/react-router'

import { getDb } from '@/db'
import { feedback, feedbackInvites, products } from '@/db/schema'
import {
  databaseErrorResponse,
  jsonError,
  jsonSuccess,
  methodNotAllowed,
  optionsResponse,
} from '@/server/product-api'

const ALLOW = 'GET, HEAD, OPTIONS'
const DEFAULT_LIMIT = 50
const MAX_LIMIT = 50
const SENTIMENTS = ['positive', 'negative', 'neutral'] as const
type Sentiment = (typeof SENTIMENTS)[number]
const methodNotAllowedHandler = () => methodNotAllowed(ALLOW)

export interface FeedbackSentimentItem {
  id: number
  rating: number
  sentiment_label: Sentiment
  customer_name: string
  item_name: string
  message: string
  product_image: string | null
  created_at: string
}

export interface FeedbackSentimentList {
  items: FeedbackSentimentItem[]
  total: number
}

export const Route = createFileRoute('/api/v1/stats/feedback-sentiments')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const rawSentiment = url.searchParams.get('sentiment')
        const rawLimit = url.searchParams.get('limit')
        const rawOffset = url.searchParams.get('offset')

        if (
          rawSentiment === null ||
          !SENTIMENTS.includes(rawSentiment as Sentiment)
        ) {
          return jsonError(
            'Parameter sentiment wajib diisi dengan positive, negative, atau neutral.',
            400,
          )
        }
        const sentiment = rawSentiment as Sentiment

        const limit = rawLimit === null ? DEFAULT_LIMIT : Number(rawLimit)
        const offset = rawOffset === null ? 0 : Number(rawOffset)

        if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
          return jsonError(
            `Parameter limit harus berupa bilangan 1–${MAX_LIMIT}.`,
            400,
          )
        }

        if (!Number.isInteger(offset) || offset < 0) {
          return jsonError('Parameter offset harus berupa bilangan ≥ 0.', 400)
        }

        try {
          const db = getDb()

          const [totalRow] = await db
            .select({ value: count() })
            .from(feedback)
            .where(eq(feedback.sentimentLabel, sentiment))

          const rows = await db
            .select({
              id: feedback.id,
              rating: feedback.rating,
              sentimentLabel: feedback.sentimentLabel,
              customerName: feedback.customerName,
              itemName: feedback.itemName,
              message: feedback.message,
              productImage: products.imageUrl,
              createdAt: feedback.createdAt,
            })
            .from(feedback)
            .leftJoin(
              feedbackInvites,
              eq(feedback.inviteId, feedbackInvites.id),
            )
            .leftJoin(products, eq(feedbackInvites.productId, products.id))
            .where(eq(feedback.sentimentLabel, sentiment))
            .orderBy(desc(feedback.createdAt), desc(feedback.id))
            .limit(limit)
            .offset(offset)

          const data: FeedbackSentimentList = {
            items: rows.map((row) => ({
              id: row.id,
              rating: row.rating,
              sentiment_label: sentiment,
              customer_name: row.customerName,
              item_name: row.itemName,
              message: row.message,
              product_image: row.productImage,
              created_at: row.createdAt.toISOString(),
            })),
            total: totalRow.value,
          }

          return jsonSuccess(data, 'Feedback sentiments retrieved successfully')
        } catch (error) {
          return databaseErrorResponse(
            '[GET /api/v1/stats/feedback-sentiments]',
            error,
            'Gagal mengambil daftar rating & sentimen.',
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
