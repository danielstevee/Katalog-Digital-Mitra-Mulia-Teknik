// Store produk katalog berbasis localStorage — mock front-end.
// Dipakai bersama oleh dashboard admin (kelola produk) dan halaman etalase
// publik /products, jadi produk yang ditambah admin langsung terlihat di sana.
//
// CATATAN UNTUK BACKEND: fungsi ini adalah pengganti sementara endpoint
// POST /api/v1/products dan GET /api/v1/products (lihat API_CONTRACT.md v1.2).
// Saat backend siap, ganti isi readProducts/addProduct dengan fetch ke API
// tanpa mengubah komponen yang memakai useProducts().

import { useCallback, useEffect, useState } from 'react'

import { seedProducts } from './seed-products'
import type { Product, ProductInput } from './types'

/** Key localStorage. Ganti versi bila struktur data berubah. */
const STORAGE_KEY = 'mmt-products-v1'

type Listener = () => void

const listeners = new Set<Listener>()

function notify() {
  for (const listener of listeners) listener()
}

function isProduct(value: unknown): value is Product {
  if (!value || typeof value !== 'object') return false
  const p = value as Partial<Product>
  return (
    typeof p.id === 'number' &&
    typeof p.name === 'string' &&
    typeof p.description === 'string' &&
    typeof p.price === 'number' &&
    typeof p.category === 'string' &&
    (p.status === 'draft' || p.status === 'published')
  )
}

/** Baca semua produk (draft + published). Seed dipakai saat localStorage kosong. */
export function readProducts(): Product[] {
  if (typeof window === 'undefined') return seedProducts
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedProducts
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return seedProducts
    const valid = parsed.filter(isProduct)
    // Produk lama dari seed yang belum tersimpan ikut ditampilkan.
    const storedIds = new Set(valid.map((p) => p.id))
    return [...valid, ...seedProducts.filter((s) => !storedIds.has(s.id))].sort(
      (a, b) => a.id - b.id,
    )
  } catch {
    return seedProducts
  }
}

function writeProducts(products: Product[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products))
  } catch {
    throw new Error(
      'Penyimpanan browser penuh. Kecilkan ukuran foto atau hapus beberapa produk demo terlebih dahulu.',
    )
  }
  notify()
}

/** Tambah produk baru (dari form admin). ID selalu > 80 agar tidak bentrok dengan ID UMKM. */
export function addProduct(input: ProductInput): Product {
  const now = new Date().toISOString()
  const products = readProducts()
  const nextId = products.reduce((max, p) => Math.max(max, p.id), 80) + 1
  const product: Product = {
    id: nextId,
    ...input,
    created_at: now,
    updated_at: now,
  }
  writeProducts([...products, product])
  return product
}

/** Kembalikan data demo ke seed awal (hanya menghapus produk buatan admin). */
export function resetProducts(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STORAGE_KEY)
  notify()
}

export interface ProductsState {
  products: Product[]
  /** false selama render server / sebelum localStorage dibaca (hindari hydration mismatch). */
  ready: boolean
}

/**
 * Hook daftar produk. Mulai dari seed dengan ready=false, lalu membaca
 * localStorage di client sehingga aman dipakai pada halaman SSR.
 */
export function useProducts(): ProductsState {
  const [state, setState] = useState<ProductsState>({
    products: seedProducts,
    ready: false,
  })

  const sync = useCallback(() => {
    setState({ products: readProducts(), ready: true })
  }, [])

  useEffect(() => {
    sync()
    listeners.add(sync)
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === STORAGE_KEY) sync()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(sync)
      window.removeEventListener('storage', onStorage)
    }
  }, [sync])

  return state
}
