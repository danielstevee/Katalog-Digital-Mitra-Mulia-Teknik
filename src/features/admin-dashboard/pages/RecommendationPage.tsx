import { useMemo, useState } from 'react'

import RelatedProducts from '@/features/admin-dashboard/components/RelatedProducts'
import {
  Badge,
  Card,
  ErrorBox,
  Loading,
} from '@/features/admin-dashboard/components/ui'
import { rupiah } from '@/features/admin-dashboard/lib/format'
import type {
  CatalogItem,
  RecommendationsData,
} from '@/features/admin-dashboard/lib/types'
import { useJson } from '@/features/admin-dashboard/lib/useJson'

const PREP_HINT =
  'Jalankan `python data-science/scripts/prep_dashboard.py` untuk membuat file data, lalu muat ulang halaman.'

export default function RecommendationPage() {
  const { status, data, error } = useJson<RecommendationsData>(
    'recommendations.json',
  )
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(14) // OLI KAESER
  const [limit, setLimit] = useState(5)

  const filtered = useMemo<CatalogItem[]>(() => {
    if (!data) return []
    const q = query.trim().toLowerCase()
    return q
      ? data.products.filter((p) =>
          `${p.name} ${p.subcategory} ${p.brand}`.toLowerCase().includes(q),
        )
      : data.products
  }, [data, query])

  if (status === 'loading') return <Loading />
  if (status === 'error') return <ErrorBox error={error} hint={PREP_HINT} />

  const product =
    data.products.find((p) => p.id === selectedId) ?? data.products[0]

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <Card title="Pilih produk">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama, kategori, atau merek..."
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
                <span className="block font-medium leading-snug">{p.name}</span>
                <span
                  className={`block text-xs ${
                    p.id === product.id ? 'text-white/80' : 'text-[var(--sea-ink-soft)]'
                  }`}
                >
                  {p.subcategory}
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

      <div className="space-y-5">
        <section className=" bg-[var(--brand-blue)] p-6 text-white">
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-white/15 text-white">{product.category}</Badge>
            <Badge className="bg-white/15 text-white">
              {product.subcategory}
            </Badge>
            <Badge className="bg-white/15 text-white">
              {product.brand.startsWith('UMUM')
                ? 'Cocok untuk berbagai merek'
                : `Merek ${product.brand}`}
            </Badge>
          </div>
          <h2 className="mt-3 text-2xl font-bold tracking-tight">
            {product.name}
          </h2>
          <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-white/80">
            {product.description}
          </p>
          <p className="mt-3 text-xs text-white/60">
            Harga estimasi {rupiah(product.price_estimate)}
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
          <RelatedProducts
            productId={product.id}
            data={data}
            limit={limit}
            onSelect={(p) => p && setSelectedId(p.id)}
          />
        </Card>
      </div>
    </div>
  )
}
