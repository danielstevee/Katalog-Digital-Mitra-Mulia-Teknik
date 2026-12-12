import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, CheckCircle2, Tag } from 'lucide-react'
import type {
  CatalogItem,
  RecommendationsData,
} from '../admin-dashboard/lib/types'
import ProductActions from './components/ProductActions'
import ProductBenefits from './components/ProductBenefits'
import ProductContactCTA from './components/ProductContactCTA'
import ProductImage from './components/ProductImage'
import ProductInquiryDialog from './components/ProductInquiryDialog'
import type {InquiryIntent} from './components/ProductInquiryDialog';
import RelatedProductsSection from './components/RelatedProductsSection'
import { formatRupiah, toProductTitle } from './lib/format'

interface ProductDetailPageProps {
  product: CatalogItem
  recommendations: RecommendationsData
}

export default function ProductDetailPage({
  product,
  recommendations,
}: ProductDetailPageProps) {
  const navigate = useNavigate()
  const [inquiryIntent, setInquiryIntent] = useState<InquiryIntent | null>(null)
  const productName = toProductTitle(product.name)

  function handleRelatedProductSelect(item: CatalogItem | null) {
    if (!item) return
    void navigate({
      to: '/products/$id',
      params: { id: String(item.id) },
    })
  }

  return (
    <main className="product-detail-page min-h-screen bg-white text-[#17191D]">
      <div className="mx-auto max-w-6xl px-5 sm:px-7 lg:px-8">
        <nav aria-label="Breadcrumb" className="pt-6 pb-3 text-xs text-[#777E88]">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[#626B76] no-underline transition-colors hover:text-[#0142BC]"
          >
            <ArrowLeft size={14} />
            Kembali ke katalog
          </Link>
          <span className="mx-2 text-[#C4C8CE]">/</span>
          <span className="text-[#252A31]">Detail Produk</span>
        </nav>

        <section
          aria-labelledby="product-title"
          className="grid items-center gap-8 border-b border-[#ECEDEF] py-7 sm:py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-12"
        >
          <div className="order-2 lg:order-1">
            <div className="mb-6 inline-flex min-h-11 w-full items-center gap-3 bg-[#0142BC] px-5 py-2.5 text-white sm:max-w-[520px]">
              <Tag aria-hidden="true" size={16} />
              <span className="text-xs font-medium text-white/85">
                Harga 
              </span>
              <span className="ml-auto text-lg font-semibold tracking-wide sm:text-xl">
                {formatRupiah(product.price_estimate)}
              </span>
            </div>

            <div className="mb-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#EEF3FF] px-3 py-1 text-xs font-semibold text-[#0142BC]">
                {product.category}
              </span>
              <span className="rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-medium text-[#59616B]">
                {product.brand}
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

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#626B76]">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 size={15} className="text-[#0142BC]" />
                Kategori: {product.subcategory}
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 size={15} className="text-[#0142BC]" />
                Merek: {product.brand}
              </span>
            </div>

            <ProductActions onAction={setInquiryIntent} />
          </div>

          <div className="order-1 lg:order-2">
            <ProductImage productId={product.id} productName={productName} />
          </div>
        </section>

        <RelatedProductsSection
          productId={product.id}
          data={recommendations}
          onSelect={handleRelatedProductSelect}
        />

        <ProductContactCTA
          productName={productName}
          onContact={() => setInquiryIntent('contact')}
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
