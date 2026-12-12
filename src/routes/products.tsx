import { useMemo, useState } from 'react'

import { createFileRoute } from '@tanstack/react-router'

import { rupiah } from '../features/products/lib/format'
import { useProducts } from '../features/products/lib/store'
import type { Product } from '../features/products/lib/types'

export const Route = createFileRoute('/products')({
  component: ProductsPage,
  head: () => ({
    meta: [{ title: 'Produk - Katalog Digital MMT' }],
  }),
})

const SPEC_BADGES = 3

function ProductCard({ product }: { product: Product }) {
  const specs = Object.entries(product.specifications)
    .filter(([, value]) => value)
    .slice(0, SPEC_BADGES)

  return (
    <article className="island-shell feature-card rise-in flex flex-col rounded-2xl p-5">
      {product.image_url ? (
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="mb-4 h-40 w-full rounded-xl border border-[var(--line)] object-cover"
        />
      ) : (
        <div className="mb-4 flex h-40 w-full items-center justify-center rounded-xl border border-dashed border-[var(--line)] bg-white/50 text-4xl font-bold text-[var(--lagoon-deep)]">
          {(product.name.charAt(0) || '?').toUpperCase()}
        </div>
      )}

      <p className="island-kicker mb-1">{product.category}</p>
      <h3 className="mb-1 text-base font-semibold text-[var(--sea-ink)]">
        {product.name}
      </h3>
      <p className="mb-2 text-sm font-bold text-[var(--lagoon-deep)]">
        {rupiah(product.price)}
      </p>
      <p className="m-0 mb-3 text-sm leading-6 text-[var(--sea-ink-soft)]">
        {product.description}
      </p>

      {specs.length > 0 && (
        <ul className="mt-auto flex flex-wrap gap-1.5 p-0">
          {specs.map(([key, value]) => (
            <li
              key={key}
              className="rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-2.5 py-0.5 text-xs text-[var(--sea-ink-soft)]"
            >
              <b className="font-semibold text-[var(--sea-ink)]">{key}:</b>{' '}
              {value}
            </li>
          ))}
        </ul>
      )}

      {product.compatibility.length > 0 && (
        <p className="mt-2 mb-0 text-xs text-[var(--sea-ink-soft)]">
          Kompatibel: {product.compatibility.join(', ')}
        </p>
      )}
    </article>
  )
}

function CardSkeleton() {
  return (
    <div className="island-shell animate-pulse rounded-2xl p-5">
      <div className="mb-4 h-40 w-full rounded-xl bg-[var(--line)]" />
      <div className="mb-2 h-3 w-24 rounded bg-[var(--line)]" />
      <div className="mb-2 h-4 w-3/4 rounded bg-[var(--line)]" />
      <div className="h-3 w-28 rounded bg-[var(--line)]" />
    </div>
  )
}

function ProductsPage() {
  const { products, ready } = useProducts()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const published = useMemo(
    () => products.filter((p) => p.status === 'published'),
    [products],
  )

  const categories = useMemo(
    () => [...new Set(published.map((p) => p.category))].sort(),
    [published],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return published.filter(
      (p) =>
        (category === 'all' || p.category === category) &&
        (!q ||
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)),
    )
  }, [published, query, category])

  return (
    <main className="page-wrap px-4 py-12">
      <section className="island-shell rounded-2xl p-6 sm:p-8">
        <p className="island-kicker mb-2">Katalog</p>
        <h1 className="display-title mb-3 text-4xl font-bold text-[var(--sea-ink)] sm:text-5xl">
          Produk
        </h1>
        <p className="m-0 max-w-3xl text-base leading-8 text-[var(--sea-ink-soft)]">
          Daftar produk CV. Mitra Mulia Teknik — unit kompresor dan berbagai
          sparepart. Harga bersifat estimasi; hubungi kami untuk penawaran
          terbaru.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari produk…"
            aria-label="Cari produk"
            className="min-w-56 flex-1 rounded-full border border-[var(--line)] bg-white/70 px-4 py-2.5 text-sm text-[var(--sea-ink)] outline-none placeholder:text-[var(--sea-ink-soft)] focus:border-[var(--lagoon-deep)]"
          />
          <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
            {ready ? `${visible.length} produk` : 'Memuat…'}
          </p>
        </div>

        {categories.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('all')}
              aria-pressed={category === 'all'}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                category === 'all'
                  ? 'border-[var(--lagoon-deep)] bg-[rgba(79,184,178,0.18)] text-[var(--lagoon-deep)]'
                  : 'border-[var(--chip-line)] bg-[var(--chip-bg)] text-[var(--sea-ink-soft)]'
              }`}
            >
              Semua kategori
            </button>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === c
                    ? 'border-[var(--lagoon-deep)] bg-[rgba(79,184,178,0.18)] text-[var(--lagoon-deep)]'
                    : 'border-[var(--chip-line)] bg-[var(--chip-bg)] text-[var(--sea-ink-soft)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </section>

      {!ready ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="island-shell mt-8 rounded-2xl p-8 text-center">
          <p className="m-0 font-semibold text-[var(--sea-ink)]">
            Produk tidak ditemukan
          </p>
          <p className="mt-1 mb-4 text-sm text-[var(--sea-ink-soft)]">
            Coba kata kunci lain atau pilih kategori “Semua kategori”.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setCategory('all')
            }}
            className="rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-5 py-2 text-sm font-semibold text-[var(--lagoon-deep)] transition hover:bg-[rgba(79,184,178,0.24)]"
          >
            Reset pencarian
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      <p className="mt-6 text-xs text-[var(--sea-ink-soft)]">
        Sebagian data katalog berasal dari daftar produk UMKM. Produk baru
        ditambahkan lewat dashboard admin.
      </p>
    </main>
  )
}
