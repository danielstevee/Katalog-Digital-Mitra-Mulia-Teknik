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
  | 'DATABASE_ERROR'
  | 'NETWORK_ERROR'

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
