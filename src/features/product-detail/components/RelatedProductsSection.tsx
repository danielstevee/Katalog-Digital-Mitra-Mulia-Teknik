import { ArrowRight } from 'lucide-react'
import RelatedProducts from '@/features/admin-dashboard/components/RelatedProducts'
import type {
  CatalogItem,
  RecommendationsData,
} from '@/features/admin-dashboard/lib/types'

interface RelatedProductsSectionProps {
  products: RecommendedProduct[]
  onSelect: (item: RecommendedProduct) => void
}

export default function RelatedProductsSection({
  products,
  onSelect,
}: RelatedProductsSectionProps) {
  return (
    <section aria-labelledby="related-products-title" className="py-10 sm:py-14">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2
            id="related-products-title"
            className="text-2xl font-semibold text-[#16181D] sm:text-3xl"
          >
            Produk Relevan
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5F6368]">
            Rekomendasi sparepart dan unit kompresor yang relevan dengan produk
            yang sedang Anda lihat.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280]">
          Rekomendasi katalog
          <ArrowRight size={14} />
        </span>
      </div>

      <RelatedProducts
        products={products}
        limit={6}
        onSelect={(item) => {
          if (item) onSelect(item)
        }}
        variant="catalog"
      />
    </section>
  )
}
