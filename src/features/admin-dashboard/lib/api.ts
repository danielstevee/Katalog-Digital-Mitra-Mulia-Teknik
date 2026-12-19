// Client untuk endpoint statistik dashboard admin (/api/v1/stats/dashboard).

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

interface StatsEnvelope {
  success: boolean
  message: string
  data?: DashboardStats
}

export type SentimentLabel = 'positive' | 'negative' | 'neutral'

export interface FeedbackSentimentItem {
  id: number
  rating: number
  sentiment_label: SentimentLabel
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

interface FeedbackSentimentEnvelope {
  success: boolean
  message: string
  data?: FeedbackSentimentList
}

export class StatsApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message)
    this.name = 'StatsApiError'
  }
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  let response: Response
  try {
    response = await fetch('/api/v1/stats/dashboard')
  } catch {
    throw new StatsApiError(
      'Server tidak dapat dihubungi. Pastikan aplikasi dan PostgreSQL berjalan.',
      0,
    )
  }

  let payload: StatsEnvelope
  try {
    payload = (await response.json()) as StatsEnvelope
  } catch {
    throw new StatsApiError('Response server tidak valid.', response.status)
  }

  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new StatsApiError(
      payload.message || 'Statistik dashboard gagal dimuat.',
      response.status,
    )
  }

  return payload.data
}

/**
 * Daftar feedback terbaru dengan label sentimen tertentu dari model
 * (untuk tab filter di kartu "Kualitas layanan" halaman Ringkasan).
 */
export async function fetchFeedbackSentiments(
  sentiment: SentimentLabel,
  limit = 50,
  offset = 0,
): Promise<FeedbackSentimentList> {
  let response: Response
  try {
    response = await fetch(
      `/api/v1/stats/feedback-sentiments?sentiment=${sentiment}&limit=${limit}&offset=${offset}`,
    )
  } catch {
    throw new StatsApiError(
      'Server tidak dapat dihubungi. Pastikan aplikasi dan PostgreSQL berjalan.',
      0,
    )
  }

  let payload: FeedbackSentimentEnvelope
  try {
    payload = (await response.json()) as FeedbackSentimentEnvelope
  } catch {
    throw new StatsApiError('Response server tidak valid.', response.status)
  }

  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new StatsApiError(
      payload.message || 'Daftar rating & sentimen gagal dimuat.',
      response.status,
    )
  }

  return payload.data
}
