import { useEffect, useMemo, useState } from 'react'

import RelatedProducts from '@/features/admin-dashboard/components/RelatedProducts'
import {
  Badge,
  Card,
  ErrorBox,
  Loading,
} from '@/features/admin-dashboard/components/ui'
import { fetchProductRecommendations } from '@/features/products/lib/api'
import { rupiah } from '@/features/products/lib/format'
import { useProducts } from '@/features/products/lib/store'
import type { RecommendedProduct } from '@/features/products/lib/types'

type RecommendationState =
  | { status: 'loading'; items: RecommendedProduct[]; error: null }
  | { status: 'ready'; items: RecommendedProduct[]; error: null }
  | { status: 'error'; items: RecommendedProduct[]; error: unknown }

export default function RecommendationPage() {
  const { products, ready, error: productsError } = useProducts()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [limit, setLimit] = useState(5)
  const [recommendations, setRecommendations] = useState<RecommendationState>({
    status: 'loading',
    items: [],
    error: null,
  })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q
      ? products.filter((p) =>
          `${p.name} ${p.category}`.toLowerCase().includes(q),
        )
      : products
  }, [products, query])

  const selected = useMemo(
    () =>
      products.find((p) => p.id === selectedId) ??
      (products.length ? products[0] : null),
    [products, selectedId],
  )
  const selectedProductId = selected ? selected.id : null

  useEffect(() => {
    if (selectedProductId === null) return
    let alive = true
    setRecommendations({ status: 'loading', items: [], error: null })
    fetchProductRecommendations(selectedProductId)
      .then((items) => {
        if (alive) setRecommendations({ status: 'ready', items, error: null })
      })
      .catch((error: unknown) => {
        if (alive) setRecommendations({ status: 'error', items: [], error })
      })
    return () => {
      alive = false
    }
  }, [selectedProductId])

  if (!ready && !productsError) return <Loading text="Memuat produk..." />
  if (productsError) return <ErrorBox error={productsError} />

  if (!products.length) {
    return (
      <Card title="Rekomendasi produk">
        <p className="text-sm text-[var(--sea-ink-soft)]">
          Belum ada produk di katalog. Tambahkan produk lewat tab Kelola produk
          untuk melihat rekomendasinya di sini.
        </p>
      </Card>
    )
  }

  const product = selected ?? products[0]

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <Card title="Pilih produk">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama atau kategori..."
          className="w-full border border-line bg-page px-3 py-2.5 text-sm focus:border-[var(--brand-blue)] focus:bg-white focus:outline-none"
        />
        <ul className="mt-3 max-h-[440px] space-y-1 overflow-y-auto pr-1">
          {filtered.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`w-full px-3 py-2 text-left text-sm transition-colors ${
                  p.id === product.id
                    ? 'bg-[var(--brand-blue)] text-white'
                    : 'hover:bg-[var(--link-bg-hover)]'
                }`}
              >
                <span className="block font-medium leading-snug">
                  {p.name}
                </span>
                <span
                  className={`block text-xs ${
                    p.id === product.id
                      ? 'text-white/80'
                      : 'text-[var(--sea-ink-soft)]'
                  }`}
                >
                  {p.category}
                </span>
              </button>
            </li>
          ))}
          {!filtered.length && (
            <li className="px-3 py-2 text-sm text-[var(--sea-ink-soft)]">
              Tidak ada produk yang cocok.
            </li>
          )}
        </ul>
      </Card>

      <div className="min-w-0 space-y-5">
        <section className="bg-[var(--brand-blue)] p-6 text-white">
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-white/15 text-white">{product.category}</Badge>
          </div>
          <h2 className="mt-3 text-2xl font-bold tracking-tight">
            {product.name}
          </h2>
          <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-white/80">
            {product.description}
          </p>
          <p className="mt-3 text-xs text-white/60">
            {product.price === null
              ? 'Harga berdasarkan penawaran'
              : `Harga ${rupiah(product.price)}`}
          </p>
        </section>

        <Card title="Produk dan jasa terkait">
          <div className="mb-4 flex items-center gap-3 text-[13px] text-[var(--sea-ink-soft)]">
            Tampilkan
            <input
              type="range"
              min={3}
              max={10}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="accent-[var(--brand-blue)]"
            />
            <span className="tabular-nums font-semibold text-[var(--sea-ink)]">
              {limit} item
            </span>
          </div>
          {recommendations.status === 'loading' ? (
            <Loading text="Memuat rekomendasi..." />
          ) : recommendations.status === 'error' ? (
            <ErrorBox
              error={recommendations.error}
              hint="Rekomendasi dihitung layanan Data Science setiap katalog berubah; coba muat ulang sebentar lagi."
            />
          ) : (
            <RelatedProducts
              variant="catalog"
              products={recommendations.items}
              limit={limit}
              onSelect={(item) => {
                if (item) setSelectedId(item.id)
              }}
            />
          )}
        </Card>
      </div>
    </div>
  )
}
