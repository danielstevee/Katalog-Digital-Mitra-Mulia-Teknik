import type { CatalogItem, RecommendationsData } from '../lib/types'
import { ArrowUpRight, Package, Wrench } from 'lucide-react'

import { Badge } from './ui'

const REASON_STYLE: Record<string, string> = {
  'Sering dipesan bersama': 'bg-brand-soft text-brand',
  'Layanan terkait': 'bg-series-2/10 text-[#b84a12]',
  'Merek kompatibel sama': 'bg-good/10 text-[#006c10]',
  'Produk serupa': 'bg-line text-ink-2',
  'Produk terkait': 'bg-line text-ink-2',
}

interface RelatedProductsProps {
  productId: number
  data: RecommendationsData
  limit?: number
  onSelect?: (item: CatalogItem | null) => void
  variant?: 'dashboard' | 'catalog'
}

/**
 * Daftar rekomendasi untuk satu produk.
 * Bisa dipakai ulang di halaman detail katalog:
 *   <RelatedProducts productId={14} data={recommendationsJson} limit={5} onSelect={(item) => ...} />
 */
export default function RelatedProducts({
  productId,
  data,
  limit = 5,
  onSelect,
  variant = 'dashboard',
}: RelatedProductsProps) {
  const recs = (data.recommendations[String(productId)] ?? []).slice(0, limit)
  const byId: Record<
    'product' | 'service',
    Record<number, CatalogItem | undefined>
  > = {
    product: Object.fromEntries(data.products.map((p) => [p.id, p])),
    service: Object.fromEntries(data.services.map((s) => [s.id, s])),
  }

  if (!recs.length) {
    return (
      <p
        className={
          variant === 'catalog' ? 'text-sm text-[#68717D]' : 'text-sm text-ink-2'
        }
      >
        Belum ada rekomendasi untuk produk ini.
      </p>
    )
  }

  if (variant === 'catalog') {
    return (
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recs.map((r) => {
          const item = byId[r.item_type][r.id]
          const isProduct = r.item_type === 'product'
          const price = item
            ? new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                maximumFractionDigits: 0,
              }).format(item.price_estimate)
            : null

          return (
            <li key={`${r.item_type}-${r.id}`}>
              <button
                type="button"
                onClick={() => onSelect?.(isProduct ? (item ?? null) : null)}
                disabled={!isProduct || !item || !onSelect}
                aria-label={
                  isProduct && item
                    ? `Lihat detail ${item.name}`
                    : `Rekomendasi jasa ${item?.name ?? r.id}`
                }
                className="group flex h-full w-full flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white text-left transition-all enabled:hover:-translate-y-1 enabled:hover:border-[#0142BC] enabled:hover:shadow-[0_12px_28px_rgba(1,66,188,0.10)] disabled:cursor-default"
              >
                <div className="relative flex h-36 w-full items-center justify-center bg-[#F5F8FF] text-[#0142BC]">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(1,66,188,0.10),transparent_65%)]" />
                  {isProduct ? (
                    <Package
                      aria-hidden="true"
                      size={48}
                      strokeWidth={1.2}
                      className="relative"
                    />
                  ) : (
                    <Wrench
                      aria-hidden="true"
                      size={46}
                      strokeWidth={1.2}
                      className="relative"
                    />
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-[#0142BC] shadow-sm">
                    {isProduct ? 'Produk' : 'Jasa'}
                  </span>
                  <span className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#0142BC] text-xs font-semibold text-white">
                    {r.rank}
                  </span>
                </div>
                <div className="flex flex-1 flex-col items-start p-4">
                  <span className="text-[10px] font-semibold tracking-[0.12em] text-[#7B818A] uppercase">
                    {item?.category ??
                      (isProduct ? 'Produk terkait' : 'Layanan terkait')}
                  </span>
                  <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 font-semibold text-[#20242A]">
                    {item?.name ?? `ID ${r.id}`}
                  </p>
                  {item && (
                    <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-4 text-[#68717D]">
                      {item.description}
                    </p>
                  )}
                  <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-2">
                    <Badge className="bg-[#F1F3F5] text-[#59616B]">
                      {r.reason}
                    </Badge>
                    {price && (
                      <span className="text-[11px] font-semibold text-[#0142BC]">
                        Est. {price}
                      </span>
                    )}
                  </div>
                  {isProduct && (
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0142BC]">
                      Lihat detail
                      <ArrowUpRight size={14} />
                    </span>
                  )}
                </div>
              </button>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {recs.map((r) => {
        const item = byId[r.item_type][r.id]
        return (
          <li key={`${r.item_type}-${r.id}`}>
            <button
              type="button"
              onClick={() =>
                onSelect?.(r.item_type === 'product' ? (item ?? null) : null)
              }
              disabled={r.item_type !== 'product' || !item || !onSelect}
              className="flex h-full w-full flex-col items-start gap-2 rounded-xl border border-line bg-white p-3.5 text-left transition-colors enabled:hover:border-brand enabled:hover:bg-brand-soft/40 disabled:cursor-default"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-2">
                  {r.item_type === 'service' ? 'Jasa' : 'Produk'}
                </span>
                <span className="tabular flex h-6 w-6 items-center justify-center rounded-full bg-page text-xs font-semibold text-navy">
                  {r.rank}
                </span>
              </div>
              <p className="text-sm font-semibold leading-snug text-navy">
                {item?.name ?? `ID ${r.id}`}
              </p>
              <Badge className={REASON_STYLE[r.reason] ?? 'bg-line text-ink-2'}>
                {r.reason}
              </Badge>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
