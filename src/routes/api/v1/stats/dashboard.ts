import { count, desc, eq, sql } from 'drizzle-orm'
import { createFileRoute } from '@tanstack/react-router'

import { getDb } from '@/db'
import {
  feedback,
  feedbackInvites,
  products,
  whatsappClicks,
} from '@/db/schema'
import { jsonError, jsonSuccess } from '@/server/product-api'

export interface RatingBucket {
  rating: number
  count: number
}

export interface SentimentSummary {
  positive: number
  negative: number
  neutral: number
  unlabeled: number
}

export interface MonthlyCount {
  month: string
  count: number
}

export interface DailyCount {
  date: string
  count: number
}

export interface SourceCount {
  source: string
  count: number
}

export interface DashboardStats {
  total_products: number
  total_feedback: number
  whatsapp_clicks: number
  top_product: {
    id: number
    name: string
    feedback_count: number
  } | null
  average_rating: number | null
  rating_distribution: RatingBucket[]
  sentiment_summary: SentimentSummary
  feedback_monthly: MonthlyCount[]
  whatsapp_clicks_daily: DailyCount[]
  clicks_by_source: SourceCount[]
}

/** 12 kunci bulan terakhir (UTC) dalam format YYYY-MM, terlama lebih dulu. */
function lastMonthKeys(count_: number): string[] {
  const keys: string[] = []
  const now = new Date()
  for (let i = count_ - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
    keys.push(
      `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`,
    )
  }
  return keys
}

/** 30 kunci tanggal terakhir (UTC) dalam format YYYY-MM-DD, terlama lebih dulu. */
function lastDayKeys(count_: number): string[] {
  const keys: string[] = []
  const today = new Date()
  for (let i = count_ - 1; i >= 0; i--) {
    const d = new Date(
      Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate() - i,
      ),
    )
    keys.push(d.toISOString().slice(0, 10))
  }
  return keys
}

export const Route = createFileRoute('/api/v1/stats/dashboard')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const db = getDb()

          const [productCount] = await db
            .select({ value: count() })
            .from(products)

          const [feedbackCount] = await db
            .select({ value: count() })
            .from(feedback)

          const [clickCount] = await db
            .select({ value: count() })
            .from(whatsappClicks)

          const ratingRow = await db
            .select({
              average: sql<number | null>`avg(${feedback.rating})`,
            })
            .from(feedback)

          const topRows = await db
            .select({
              id: products.id,
              name: products.name,
              feedback_count: count(feedback.id),
            })
            .from(feedback)
            .innerJoin(
              feedbackInvites,
              eq(feedback.inviteId, feedbackInvites.id),
            )
            .innerJoin(products, eq(feedbackInvites.productId, products.id))
            .groupBy(products.id, products.name)
            .orderBy(desc(count(feedback.id)))
            .limit(1)

          // Distribusi rating: selalu 5 entri (5..1), 0 bila belum ada feedback.
          const ratingRows = await db
            .select({
              rating: feedback.rating,
              count: count(),
            })
            .from(feedback)
            .groupBy(feedback.rating)
          const ratingCounts = new Map(
            ratingRows.map((r) => [Number(r.rating), r.count]),
          )
          const rating_distribution: RatingBucket[] = [5, 4, 3, 2, 1].map(
            (rating) => ({ rating, count: ratingCounts.get(rating) ?? 0 }),
          )

          // Ringkasan sentimen dari model Data Science (bisa belum dilabeli).
          const sentimentRows = await db
            .select({
              label: feedback.sentimentLabel,
              count: count(),
            })
            .from(feedback)
            .groupBy(feedback.sentimentLabel)
          const sentiment_summary: SentimentSummary = {
            positive: 0,
            negative: 0,
            neutral: 0,
            unlabeled: 0,
          }
          for (const row of sentimentRows) {
            if (row.label === 'positive') sentiment_summary.positive = row.count
            else if (row.label === 'negative')
              sentiment_summary.negative = row.count
            else if (row.label === 'neutral')
              sentiment_summary.neutral = row.count
            else sentiment_summary.unlabeled += row.count
          }

          // Feedback per bulan, 12 bulan terakhir, bulan kosong diisi 0.
          const monthRows = await db
            .select({
              month: sql<string>`to_char(${feedback.createdAt}, 'YYYY-MM')`,
              count: count(),
            })
            .from(feedback)
            .where(sql`${feedback.createdAt} >= now() - interval '12 months'`)
            .groupBy(sql`1`)
            .orderBy(sql`1`)
          const monthCounts = new Map(monthRows.map((r) => [r.month, r.count]))
          const feedback_monthly: MonthlyCount[] = lastMonthKeys(12).map(
            (month) => ({ month, count: monthCounts.get(month) ?? 0 }),
          )

          // Klik WhatsApp per hari, 30 hari terakhir, hari kosong diisi 0.
          const dayRows = await db
            .select({
              date: sql<string>`to_char(${whatsappClicks.createdAt}, 'YYYY-MM-DD')`,
              count: count(),
            })
            .from(whatsappClicks)
            .where(
              sql`${whatsappClicks.createdAt} >= now() - interval '30 days'`,
            )
            .groupBy(sql`1`)
            .orderBy(sql`1`)
          const dayCounts = new Map(dayRows.map((r) => [r.date, r.count]))
          const whatsapp_clicks_daily: DailyCount[] = lastDayKeys(30).map(
            (date) => ({ date, count: dayCounts.get(date) ?? 0 }),
          )

          // Klik WhatsApp menurut titik klik (contact, product_inquiry, ...).
          const sourceRows = await db
            .select({
              source: whatsappClicks.source,
              count: count(),
            })
            .from(whatsappClicks)
            .groupBy(whatsappClicks.source)
            .orderBy(desc(count()))
          const clicks_by_source: SourceCount[] = sourceRows.map((r) => ({
            source: r.source,
            count: r.count,
          }))

          const average = ratingRow[0]?.average ?? null
          const data: DashboardStats = {
            total_products: productCount.value,
            total_feedback: feedbackCount.value,
            whatsapp_clicks: clickCount.value,
            top_product: topRows[0] ?? null,
            average_rating:
              average === null ? null : Math.round(Number(average) * 10) / 10,
            rating_distribution,
            sentiment_summary,
            feedback_monthly,
            whatsapp_clicks_daily,
            clicks_by_source,
          }

          return jsonSuccess(data, 'Dashboard stats retrieved successfully')
        } catch (error) {
          console.error('[GET /api/v1/stats/dashboard]', error)
          return jsonError('Gagal mengambil statistik dashboard.', 500)
        }
      },
    },
  },
})
