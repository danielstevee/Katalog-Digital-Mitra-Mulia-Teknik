import type { CriteriaRatings } from '@/features/feedback-pengguna/lib/rating'
import type { SentimentLabel } from '@/server/sentiment'

export type ReviewLinkStatus = 'active' | 'used' | 'expired'

export type FeedbackCategory = 'service' | 'purchase' | 'rental'

export type ReviewLinkErrorCode =
  | 'INVALID_PRODUCT_ID'
  | 'PRODUCT_NOT_FOUND'
  | 'INVALID_ORDER_REF'
  | 'DUPLICATE_ORDER_REF'
  | 'INVALID_CATEGORY'
  | 'INVALID_CUSTOMER_NAME'
  | 'INVALID_EXPIRY'
  | 'REVIEW_LINK_NOT_FOUND'
  | 'REVIEW_LINK_EXPIRED'
  | 'REVIEW_LINK_USED'
  | 'INVALID_RATING'
  | 'INVALID_COMMENT'
  | 'DUPLICATE_FEEDBACK'
  | 'DATABASE_ERROR'
  | 'NETWORK_ERROR'
  | 'RATE_LIMITED'

/** Link ulasan yang tersimpan di database dan ditampilkan di dashboard admin. */
export interface ReviewLink {
  id: number
  token: string
  magic_url: string
  product_id: number
  product_name: string
  order_ref: string
  category: FeedbackCategory
  customer_name: string
  status: ReviewLinkStatus
  /** ISO timestamp UTC. */
  expires_at: string
  used_at: string | null
  created_at: string
}

/** Payload untuk membuat magic link review baru. */
export interface CreateReviewLinkInput {
  product_id: number
  order_ref: string
  category: FeedbackCategory
  customer_name: string
  /** Opsional, 1–90 hari; default 7. */
  expires_in_days?: number
}

/** Data link ulasan publik yang sudah tervalidasi aktif untuk mengisi form feedback. */
export interface PublicReviewLink {
  status: 'active'
  order_ref: string
  category: FeedbackCategory
  customer_name: string
  expires_at: string
  product: {
    id: number
    name: string
    category: string
    image_url: string | null
  }
}

/** Payload pengiriman ulasan dari halaman publik /review/$token. */
export interface SubmitReviewInput {
  token: string
  /** Penilaian keseluruhan (bintang besar di bagian atas form, 1-5). */
  rating: number
  /** Penilaian opsional per kriteria (masing-masing 1-5). */
  criteria_ratings?: CriteriaRatings
  comment: string
}

/** Hasil pengiriman ulasan yang berhasil disimpan ke database. */
export interface SubmittedReview {
  id: number
  product_id: number
  order_ref: string
  customer_name: string
  rating: number
  comment: string
  /** Label sentimen hasil model Data Science; null bila analisis belum tersedia. */
  sentiment_label?: SentimentLabel | null
  /** Probabilitas kelas terpilih (0..1); null bila analisis belum tersedia. */
  sentiment_score?: number | null
  created_at: string
  link: {
    status: 'used'
    used_at: string
  }
}

export class ReviewLinkApiError extends Error {
  override readonly name = 'ReviewLinkApiError'

  constructor(
    readonly status: number,
    readonly code: ReviewLinkErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options)
  }

  static from(
    error: unknown,
    fallbackMessage = 'Terjadi kesalahan pada layanan link ulasan.',
  ): ReviewLinkApiError {
    if (error instanceof ReviewLinkApiError) return error
    const message = error instanceof Error ? error.message : fallbackMessage
    return new ReviewLinkApiError(500, 'DATABASE_ERROR', message, {
      cause: error,
    })
  }
}

export const FEEDBACK_CATEGORY_LABEL: Record<FeedbackCategory, string> = {
  purchase: 'Pembelian',
  rental: 'Sewa',
  service: 'Servis',
}

export const REVIEW_LINK_STATUS_LABEL: Record<ReviewLinkStatus, string> = {
  active: 'Active',
  used: 'Used',
  expired: 'Expired',
}

export const REVIEW_LINK_STATUS_HINT: Record<ReviewLinkStatus, string> = {
  active: 'dapat digunakan oleh customer',
  used: 'sudah pernah dibuka dan dipakai',
  expired: 'melewati masa berlaku',
}
