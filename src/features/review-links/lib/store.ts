// Mock penyimpanan Magic Link Review di localStorage — front-end only.
// Meniru storage backend supaya dashboard admin bisa langsung diuji:
// generate link, salin/bagikan, dan melihat status Active/Used/Expired.
//
// CATATAN UNTUK BACKEND: ganti implementasi di mock-api.ts dengan fetch ke
// POST/GET /api/admin/review-links (API_CONTRACT.md v1.3). Hook dan komponen
// tidak perlu berubah karena tipe datanya mengikuti kontrak tersebut.

import { readProducts } from '@/features/products/lib/store'

import type { ReviewLink, ReviewLinkStatus } from './types'

/** Key localStorage. Ganti versi bila struktur data berubah. */
export const REVIEW_LINKS_STORAGE_KEY = 'mmt-review-links-v1'

const DAY_MS = 24 * 60 * 60 * 1000

/** Bentuk tersimpan. Status dan magic_url dihitung ulang saat dibaca. */
interface StoredReviewLink {
  id: number
  token: string
  product_id: number
  product_name: string
  customer_name: string | null
  expires_at: string
  used_at: string | null
  created_at: string
}

export interface InsertReviewLinkInput {
  token: string
  product_id: number
  product_name: string
  customer_name: string | null
  expires_at: string
}

type Listener = () => void

const listeners = new Set<Listener>()

function notify(): void {
  for (const listener of listeners) listener()
}

export function subscribeReviewLinks(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function isStoredReviewLink(value: unknown): value is StoredReviewLink {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<StoredReviewLink>
  return (
    typeof item.id === 'number' &&
    typeof item.token === 'string' &&
    typeof item.product_id === 'number' &&
    typeof item.product_name === 'string' &&
    (item.customer_name === null || typeof item.customer_name === 'string') &&
    typeof item.expires_at === 'string' &&
    (item.used_at === null || typeof item.used_at === 'string') &&
    typeof item.created_at === 'string'
  )
}

/**
 * Status selalu dihitung dari data dan waktu saat ini.
 * Prioritas: Used lebih dulu daripada Expired, sesuai API_CONTRACT.md.
 */
export function getReviewLinkStatus(
  link: Pick<StoredReviewLink, 'used_at' | 'expires_at'>,
  now = Date.now(),
): ReviewLinkStatus {
  if (link.used_at) return 'used'
  const expires = Date.parse(link.expires_at)
  if (Number.isNaN(expires) || expires <= now) return 'expired'
  return 'active'
}

function magicUrl(token: string): string {
  const path = `/review/${encodeURIComponent(token)}`
  if (typeof window === 'undefined') return path
  return `${window.location.origin}${path}`
}

function toReviewLink(stored: StoredReviewLink): ReviewLink {
  return {
    ...stored,
    magic_url: magicUrl(stored.token),
    status: getReviewLinkStatus(stored),
  }
}

function productName(productId: number, fallback: string): string {
  const product = readProducts().find((p) => p.id === productId)
  return product?.name ?? fallback
}

function createSeedLinks(now = Date.now()): StoredReviewLink[] {
  const activeId = 1
  const usedId = 2
  const expiredId = 3
  return [
    {
      id: activeId,
      token: 'demo-review-active-7f3a9c21b6',
      product_id: 1,
      product_name: productName(1, 'Produk katalog'),
      customer_name: 'Ibu Sari',
      expires_at: new Date(now + 30 * DAY_MS).toISOString(),
      used_at: null,
      created_at: new Date(now - 15 * 60 * 1000).toISOString(),
    },
    {
      id: usedId,
      token: 'demo-review-used-4c8e19d2a7',
      product_id: 2,
      product_name: productName(2, 'Produk katalog'),
      customer_name: 'Bapak Andi',
      expires_at: new Date(now + 3 * DAY_MS).toISOString(),
      used_at: new Date(now - 2 * DAY_MS).toISOString(),
      created_at: new Date(now - 3 * DAY_MS).toISOString(),
    },
    {
      id: expiredId,
      token: 'demo-review-expired-91b5f0c3e2',
      product_id: 3,
      product_name: productName(3, 'Produk katalog'),
      customer_name: null,
      expires_at: new Date(now - 7 * DAY_MS).toISOString(),
      used_at: null,
      created_at: new Date(now - 14 * DAY_MS).toISOString(),
    },
  ]
}

function loadStored(): StoredReviewLink[] {
  if (typeof window === 'undefined') return []

  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(REVIEW_LINKS_STORAGE_KEY)
  } catch {
    return createSeedLinks()
  }

  if (raw === null) {
    const seeds = createSeedLinks()
    try {
      window.localStorage.setItem(
        REVIEW_LINKS_STORAGE_KEY,
        JSON.stringify(seeds),
      )
    } catch {
      // Penyimpanan penuh/diblokir: data demo tetap dibaca dari memori.
    }
    return seeds
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isStoredReviewLink)
  } catch {
    return []
  }
}

function saveStored(items: StoredReviewLink[]): void {
  try {
    window.localStorage.setItem(REVIEW_LINKS_STORAGE_KEY, JSON.stringify(items))
  } catch {
    throw new Error(
      'Penyimpanan browser tidak tersedia. Data link tidak dapat disimpan.',
    )
  }
}

/** Baca semua link, terbaru lebih dulu. */
export function readReviewLinks(): ReviewLink[] {
  return loadStored()
    .slice()
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .map(toReviewLink)
}

/** Simpan link baru dari mock API dan beri tahu semua hook yang terpasang. */
export function insertReviewLink(input: InsertReviewLinkInput): ReviewLink {
  const items = loadStored()
  const nextId = items.reduce((max, item) => Math.max(max, item.id), 0) + 1
  const stored: StoredReviewLink = {
    id: nextId,
    token: input.token,
    product_id: input.product_id,
    product_name: input.product_name,
    customer_name: input.customer_name,
    expires_at: input.expires_at,
    used_at: null,
    created_at: new Date().toISOString(),
  }
  saveStored([...items, stored])
  notify()
  return toReviewLink(stored)
}
