import type {
  CatalogItem,
  RecommendationsData,
} from '@/features/admin-dashboard/lib/types'
import type { RecommendedProduct } from '@/features/products/lib/types'
import { ArrowUpRight, Package, Wrench } from 'lucide-react'

import { handleProductImageError, productImageRef } from '@/lib/image'

import { Badge } from './ui'

const REASON_STYLE: Record<string, string> = {
  'Sering dipesan bersama': 'bg-brand-soft text-brand',
  'Sering dicari bersama': 'bg-brand-soft text-brand',
  'Layanan terkait': 'bg-series-2/10 text-[#b84a12]',
  'Merek kompatibel sama': 'bg-good/10 text-[#006c10]',
  'Produk serupa': 'bg-line text-ink-2',
  'Produk terkait': 'bg-line text-ink-2',
}

type CatalogRelatedProductsProps = {
  variant: 'catalog'
  products: RecommendedProduct[]
  limit?: number
  onSelect?: (item: RecommendedProduct | null) => void
}

type DashboardRelatedProductsProps = {
  variant?: 'dashboard'
  productId: number
  data: RecommendationsData
  limit?: number
  onSelect?: (item: CatalogItem | null) => void
}

type RelatedProductsProps =
  CatalogRelatedProductsProps | DashboardRelatedProductsProps

/**
 * Komponen rekomendasi yang dipakai bersama oleh dashboard dan katalog publik.
 * Dashboard tetap membaca RecommendationsData lama, sedangkan katalog publik
 * menerima RecommendedProduct[] dari API PostgreSQL.
 */
export default function RelatedProducts(props: RelatedProductsProps) {
  if (props.variant === 'catalog') {
    const { products, limit = 6, onSelect } = props
    const visibleProducts = (Array.isArray(products) ? products : []).slice(
      0,
      limit,
    )

    if (!visibleProducts.length) {
      return (
        <p className="text-sm text-[#68717D]">
          Belum ada rekomendasi untuk produk ini.
        </p>
      )
    }

    return (
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleProducts.map((product) => {
          const price =
            product.price === null
              ? null
              : new Intl.NumberFormat('id-ID', {
                  style: 'currency',
                  currency: 'IDR',
                  maximumFractionDigits: 0,
                }).format(product.price)

          return (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => onSelect?.(product)}
                disabled={!onSelect}
                aria-label={`Lihat detail ${product.name}`}
                className="group flex h-full w-full flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white text-left transition-all enabled:hover:-translate-y-1 enabled:hover:border-[#0142BC] enabled:hover:shadow-[0_12px_28px_rgba(1,66,188,0.10)] disabled:cursor-default"
              >
                <div className="relative flex h-36 w-full items-center justify-center bg-[#F5F8FF] text-[#0142BC]">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      onError={handleProductImageError}
                      ref={productImageRef}
                      className="relative max-h-full max-w-full object-contain p-4"
                    />
                  ) : (
                    <>
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(1,66,188,0.10),transparent_65%)]" />
                      <Package
                        aria-hidden="true"
                        size={48}
                        strokeWidth={1.2}
                        className="relative"
                      />
                    </>
                  )}
                </div>
                <div className="flex flex-1 flex-col items-start p-4">
                  <p className="line-clamp-2 min-h-10 text-sm leading-5 font-semibold text-[#20242A]">
                    {product.name}
                  </p>
                  <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-4 text-[#68717D]">
                    {product.description}
                  </p>
                  <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-2">
                    <Badge
                      className={
                        REASON_STYLE[product.reason] ?? 'bg-line text-ink-2'
                      }
                    >
                      {product.reason === 'Sering dipesan bersama' ||
                      product.reason === 'Sering dicari bersama'
                        ? 'Sering dicari'
                        : product.reason}
                    </Badge>
                    {price && (
                      <span className="text-[11px] font-semibold text-[#0142BC]">
                        Est. {price}
                      </span>
                    )}
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0142BC]">
                    Lihat detail
                    <ArrowUpRight size={14} />
                  </span>
                </div>
              </button>
            </li>
          )
        })}
      </ul>
    )
  }

  const { productId, data, limit = 5, onSelect } = props
  const byId: Record<
    'product' | 'service',
    Record<number, CatalogItem | undefined>
  > = {
    product: Object.fromEntries(data.products.map((p) => [p.id, p])),
    service: Object.fromEntries(data.services.map((s) => [s.id, s])),
  }
  const allRecommendations = data.recommendations[String(productId)] ?? []
  const recs = allRecommendations.slice(0, limit)

  if (!recs.length) {
    return (
      <p className="text-sm text-ink-2">
        Belum ada rekomendasi untuk produk ini.
      </p>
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
              className="flex h-full w-full flex-col items-start gap-2 border border-line bg-white p-3.5 text-left transition-colors enabled:hover:border-[var(--brand-blue)] enabled:hover:bg-[var(--link-bg-hover)] disabled:cursor-default"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--sea-ink-soft)]">
                  {r.item_type === 'service' ? 'Jasa' : 'Produk'}
                </span>
                <span className="tabular-nums flex h-6 w-6 items-center justify-center bg-page text-xs font-semibold text-[var(--sea-ink)]">
                  {r.rank}
                </span>
              </div>
              <p className="text-sm leading-snug font-semibold text-[var(--sea-ink)]">
                {item?.name ?? `ID ${r.id}`}
              </p>
              <Badge className={REASON_STYLE[r.reason] ?? 'bg-line text-ink-2'}>
                {r.reason}
              </Badge>
              {r.item_type === 'service' && (
                <Wrench aria-hidden="true" className="sr-only" />
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
