// Bentuk data Magic Link Review. Penamaan mengikuti API_CONTRACT.md v1.3
// (snake_case) agar mock frontend mudah diganti dengan fetch ke endpoint
// /api/admin/review-links tanpa mengubah komponen yang memakainya.

export type ReviewLinkStatus = 'active' | 'used' | 'expired'

/** Link yang sudah dibuat, diterima API admin dan ditampilkan di dashboard. */
export interface ReviewLink {
  id: number
  token: string
  magic_url: string
  product_id: number
  product_name: string
  /** Nama customer pada saat link dibuat; null bila tidak diisi. */
  customer_name: string | null
  status: ReviewLinkStatus
  /** ISO timestamp UTC. */
  expires_at: string
  used_at: string | null
  created_at: string
}

/** Payload generate untuk POST /api/admin/review-links. */
export interface CreateReviewLinkInput {
  product_id: number
  /** Opsional, maksimal 80 karakter setelah dipangkas. */
  customer_name?: string | null
  /** Opsional, 1–90 hari; default 7. */
  expires_in_days?: number
}

/** Error mock yang meniru format error server (404 / 410 / 422). */
export class ReviewLinkApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ReviewLinkApiError'
    this.status = status
    this.code = code
  }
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
