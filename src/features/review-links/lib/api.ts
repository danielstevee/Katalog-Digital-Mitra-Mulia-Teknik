// Mock API Magic Link Review — meniru dua endpoint admin dari API_CONTRACT.md:
//   POST /api/admin/review-links
//   GET  /api/admin/review-links
// Penyimpanan memakai localStorage; ketika backend siap, ganti fungsi di
// bawah dengan fetch tanpa mengubah komponen dashboard.

import { readProducts } from '@/features/products/lib/store'

import { insertReviewLink, readReviewLinks } from './store'
import { ReviewLinkApiError } from './types'
import type { CreateReviewLinkInput, ReviewLink } from './types'

const LIST_LATENCY_MS = 220
const CREATE_LATENCY_MS = 450
const DAY_MS = 24 * 60 * 60 * 1000
const DEFAULT_EXPIRY_DAYS = 7
const MAX_EXPIRY_DAYS = 90
const MAX_CUSTOMER_NAME_LENGTH = 80

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

function randomToken(): string {
  const bytes = new Uint8Array(24)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  )
}

/** GET /api/admin/review-links (mock). */
export async function listReviewLinks(): Promise<ReviewLink[]> {
  await delay(LIST_LATENCY_MS)
  return readReviewLinks()
}

/** POST /api/admin/review-links (mock). */
export async function generateReviewLink(
  input: CreateReviewLinkInput,
): Promise<ReviewLink> {
  await delay(CREATE_LATENCY_MS)

  if (!Number.isInteger(input.product_id)) {
    throw new ReviewLinkApiError(
      400,
      'INVALID_PRODUCT_ID',
      'ID produk tidak valid.',
    )
  }

  const product = readProducts().find((item) => item.id === input.product_id)
  if (!product) {
    throw new ReviewLinkApiError(
      404,
      'PRODUCT_NOT_FOUND',
      'Produk tidak ditemukan sehingga link ulasan tidak dapat dibuat.',
    )
  }

  const expiresInDays = input.expires_in_days ?? DEFAULT_EXPIRY_DAYS
  if (
    !Number.isInteger(expiresInDays) ||
    expiresInDays < 1 ||
    expiresInDays > MAX_EXPIRY_DAYS
  ) {
    throw new ReviewLinkApiError(
      422,
      'INVALID_EXPIRY',
      `Masa berlaku harus antara 1 dan ${MAX_EXPIRY_DAYS} hari.`,
    )
  }

  const customerName = input.customer_name?.trim() ?? null
  if (customerName && customerName.length > MAX_CUSTOMER_NAME_LENGTH) {
    throw new ReviewLinkApiError(
      422,
      'CUSTOMER_NAME_TOO_LONG',
      `Nama customer maksimal ${MAX_CUSTOMER_NAME_LENGTH} karakter.`,
    )
  }

  const expiresAt = new Date(Date.now() + expiresInDays * DAY_MS).toISOString()

  try {
    return insertReviewLink({
      token: randomToken(),
      product_id: product.id,
      product_name: product.name,
      customer_name:
        customerName && customerName.length > 0 ? customerName : null,
      expires_at: expiresAt,
    })
  } catch (error) {
    throw new ReviewLinkApiError(
      500,
      'STORAGE_ERROR',
      error instanceof Error
        ? error.message
        : 'Link gagal disimpan di browser.',
    )
  }
}
