import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Tag } from 'lucide-react'
import type {
  Product,
  ProductFeedback,
  RecommendedProduct,
} from '@/features/products/lib/types'
import ProductActions from './components/ProductActions'
import ProductBenefits from './components/ProductBenefits'
import ProductContactCTA from './components/ProductContactCTA'
import ProductFeedbacksSection from './components/ProductFeedbacksSection'
import ProductImage from './components/ProductImage'
import ProductInquiryDialog from './components/ProductInquiryDialog'
import type { InquiryIntent } from './components/ProductInquiryDialog'
import RelatedProductsSection from './components/RelatedProductsSection'
import { formatRupiah, toProductTitle } from './lib/format'
import { trackProductEvent } from '@/features/products/lib/events'

interface ProductDetailPageProps {
  product: Product
  recommendations: RecommendedProduct[]
  feedbacks: ProductFeedback[]
}

export default function ProductDetailPage({
  product,
  recommendations,
  feedbacks,
}: ProductDetailPageProps) {
  const navigate = useNavigate()
  const [inquiryIntent, setInquiryIntent] = useState<InquiryIntent | null>(null)
  const productName = toProductTitle(product.name)
  const safeRecommendations = Array.isArray(recommendations)
    ? recommendations
    : []
  const safeFeedbacks = Array.isArray(feedbacks) ? feedbacks : []

  // catat kunjungan halaman produk untuk rekomendasi "Sering dicari bersama"
  useEffect(() => {
    trackProductEvent(product.id, 'click')
  }, [product.id])

  function handleInquiry(intent: InquiryIntent) {
    if (intent === 'buy' || intent === 'rent')
      trackProductEvent(product.id, intent)
    setInquiryIntent(intent)
  }

  function handleRelatedProductSelect(item: RecommendedProduct) {
    void navigate({ to: '/products/$id', params: { id: String(item.id) } })
  }

  return (
    <main className="product-detail-page min-h-screen bg-white text-[#17191D]">
      <div className="mmt-container">
        <nav
          aria-label="Breadcrumb"
          className="pt-6 pb-1 text-xs text-[#777E88]"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[#626B76] no-underline transition-colors hover:text-[#0142BC]"
          >
            <ArrowLeft size={14} /> Kembali ke katalog
          </Link>
          <span className="mx-2 text-[#C4C8CE]">/</span>
          <span className="text-[#252A31]">Detail Produk</span>
        </nav>

        <section
          aria-labelledby="product-title"
          className="grid items-start gap-8 border-b border-[#ECEDEF] pt-4 pb-7 sm:pb-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:pb-12"
        >
          <div className="order-1">
            <div className="detail-price-bar relative isolate mb-6 inline-flex min-h-11 w-full items-center gap-3 bg-transparent px-5 py-2.5 text-white before:absolute before:inset-y-0 before:right-0 before:-z-10 before:bg-[#0142BC] sm:max-w-[520px]">
              <Tag size={16} />
              <span className="text-xs font-medium text-white/85">Harga</span>
              <span className="ml-auto text-lg font-semibold tracking-wide sm:text-xl">
                {product.price === null
                  ? 'Hubungi untuk penawaran'
                  : formatRupiah(product.price)}
              </span>
            </div>

            <div className="mb-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#EEF3FF] px-3 py-1 text-xs font-semibold text-[#0142BC]">
                {product.category}
              </span>
            </div>

            <h1
              id="product-title"
              className="max-w-2xl text-3xl leading-[1.15] font-semibold tracking-tight text-[#17191D] sm:text-4xl lg:text-[42px]"
            >
              {productName}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#505761] sm:text-[15px]">
              {product.description}
            </p>

            <ProductActions onAction={handleInquiry} />
          </div>

          <div className="order-2">
            <ProductImage
              productName={productName}
              imageUrl={product.image_url}
            />
          </div>
        </section>

        <ProductContactCTA
          productName={productName}
          onContact={() => setInquiryIntent('contact')}
        />
        <ProductFeedbacksSection feedbacks={safeFeedbacks} />
        <RelatedProductsSection
          products={safeRecommendations}
          onSelect={handleRelatedProductSelect}
        />
        <ProductBenefits />
      </div>

      {inquiryIntent && (
        <ProductInquiryDialog
          product={product}
          intent={inquiryIntent}
          onClose={() => setInquiryIntent(null)}
        />
      )}
    </main>
  )
}
