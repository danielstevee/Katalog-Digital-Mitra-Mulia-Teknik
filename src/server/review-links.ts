import { randomBytes } from 'node:crypto'

import { desc, eq } from 'drizzle-orm'

import { getDb } from '@/db'
import { feedbackInvites, products } from '@/db/schema'
import type {
  CreateReviewLinkInput,
  FeedbackCategory,
  ReviewLink,
  ReviewLinkErrorCode,
  ReviewLinkStatus,
} from '@/features/review-links/lib/types'

const DAY_MS = 24 * 60 * 60 * 1000
const DEFAULT_EXPIRY_DAYS = 7
const MAX_EXPIRY_DAYS = 90
const MAX_CUSTOMER_NAME_LENGTH = 80
const MAX_ORDER_REF_LENGTH = 80
const VALID_CATEGORIES = new Set<FeedbackCategory>([
  'service',
  'purchase',
  'rental',
])

export type ReviewLinkServerResult<T> =
  | { ok: true; data: T }
  | {
      ok: false
      status: number
      code: ReviewLinkErrorCode
      message: string
    }

type InviteRow = typeof feedbackInvites.$inferSelect

/**
 * Status selalu dihitung dari data dan waktu saat ini.
 * Prioritas: Used lebih dulu daripada Expired.
 */
export function getReviewLinkStatus(
  link: { usedAt: Date | null; expiresAt: Date },
  now = Date.now(),
): ReviewLinkStatus {
  if (link.usedAt) return 'used'
  if (link.expiresAt.getTime() <= now) return 'expired'
  return 'active'
}

function toReviewLinkDto(row: InviteRow, productName?: string): ReviewLink {
  return {
    id: row.id,
    token: row.token,
    magic_url: `/review/${encodeURIComponent(row.token)}`,
    product_id: row.productId,
    product_name: productName ?? row.itemName,
    order_ref: row.orderRef,
    category: row.category,
    customer_name: row.customerName,
    status: getReviewLinkStatus(row),
    expires_at: row.expiresAt.toISOString(),
    used_at: row.usedAt ? row.usedAt.toISOString() : null,
    created_at: row.createdAt.toISOString(),
  }
}

function fail(
  status: number,
  code: ReviewLinkErrorCode,
  message: string,
): ReviewLinkServerResult<never> {
  return { ok: false, status, code, message }
}

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const pgError = error as { code?: string; cause?: { code?: string } }
  return pgError.code === '23505' || pgError.cause?.code === '23505'
}

export async function listReviewLinksFromDb(): Promise<
  ReviewLinkServerResult<ReviewLink[]>
> {
  try {
    const db = getDb()
    const rows = await db
      .select({
        invite: feedbackInvites,
        productName: products.name,
      })
      .from(feedbackInvites)
      .innerJoin(products, eq(feedbackInvites.productId, products.id))
      .orderBy(desc(feedbackInvites.createdAt))

    return {
      ok: true,
      data: rows.map((row) => toReviewLinkDto(row.invite, row.productName)),
    }
  } catch (error) {
    console.error('[listReviewLinksFromDb]', error)
    return fail(500, 'DATABASE_ERROR', 'Daftar link ulasan gagal dimuat.')
  }
}

export async function createReviewLinkInDb(
  data: CreateReviewLinkInput,
): Promise<ReviewLinkServerResult<ReviewLink>> {
  if (!Number.isInteger(data.product_id) || data.product_id <= 0) {
    return fail(400, 'INVALID_PRODUCT_ID', 'ID produk tidak valid.')
  }

  const orderRef = data.order_ref.trim()
  if (!orderRef) {
    return fail(422, 'INVALID_ORDER_REF', 'Referensi pesanan wajib diisi.')
  }
  if (orderRef.length > MAX_ORDER_REF_LENGTH) {
    return fail(
      422,
      'INVALID_ORDER_REF',
      `Referensi pesanan maksimal ${MAX_ORDER_REF_LENGTH} karakter.`,
    )
  }

  if (!VALID_CATEGORIES.has(data.category)) {
    return fail(422, 'INVALID_CATEGORY', 'Kategori ulasan tidak valid.')
  }

  const customerName = data.customer_name.trim()
  if (!customerName) {
    return fail(422, 'INVALID_CUSTOMER_NAME', 'Nama customer wajib diisi.')
  }
  if (customerName.length > MAX_CUSTOMER_NAME_LENGTH) {
    return fail(
      422,
      'INVALID_CUSTOMER_NAME',
      `Nama customer maksimal ${MAX_CUSTOMER_NAME_LENGTH} karakter.`,
    )
  }

  const expiresInDays = data.expires_in_days ?? DEFAULT_EXPIRY_DAYS
  if (
    !Number.isInteger(expiresInDays) ||
    expiresInDays < 1 ||
    expiresInDays > MAX_EXPIRY_DAYS
  ) {
    return fail(
      422,
      'INVALID_EXPIRY',
      `Masa berlaku harus antara 1 dan ${MAX_EXPIRY_DAYS} hari.`,
    )
  }

  try {
    const db = getDb()
    const productRows = await db
      .select({ id: products.id, name: products.name })
      .from(products)
      .where(eq(products.id, data.product_id))
      .limit(1)
    const product = productRows.at(0)

    if (!product) {
      return fail(
        404,
        'PRODUCT_NOT_FOUND',
        'Produk tidak ditemukan sehingga link ulasan tidak dapat dibuat.',
      )
    }

    const token = randomBytes(24).toString('hex')
    const expiresAt = new Date(Date.now() + expiresInDays * DAY_MS)

    const insertedRows = await db
      .insert(feedbackInvites)
      .values({
        token,
        productId: product.id,
        orderRef,
        category: data.category,
        itemName: product.name,
        customerName,
        expiresAt,
      })
      .returning()
    const created = insertedRows.at(0)

    if (!created) {
      return fail(500, 'DATABASE_ERROR', 'Link ulasan gagal disimpan.')
    }

    return {
      ok: true,
      data: toReviewLinkDto(created, product.name),
    }
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      return fail(
        409,
        'DUPLICATE_ORDER_REF',
        'Referensi pesanan sudah digunakan oleh link ulasan lain.',
      )
    }
    console.error('[createReviewLinkInDb]', error)
    return fail(500, 'DATABASE_ERROR', 'Link ulasan gagal disimpan ke database.')
  }
}
