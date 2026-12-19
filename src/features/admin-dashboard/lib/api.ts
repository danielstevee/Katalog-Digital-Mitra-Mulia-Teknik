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
