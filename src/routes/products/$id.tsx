import { createFileRoute, Link } from '@tanstack/react-router'
import { useJson } from '../../features/admin-dashboard/lib/useJson'
import type { RecommendationsData } from '../../features/admin-dashboard/lib/types'
import ProductDetailPage from '../../features/product-detail/ProductDetailPage'
import { useProducts } from '../../features/products/lib/store'
import { isServiceCategory } from '../../features/products/lib/category'

export const Route = createFileRoute('/products/$id')({
  component: ProductDetailRoute,
  head: ({ params }) => ({
    meta: [
      {
        title: `Detail Produk #${params.id} - CV. Mitra Mulia Teknik`,
      },
      {
        name: 'description',
        content:
          'Informasi produk, estimasi harga, dan rekomendasi produk terkait dari CV. Mitra Mulia Teknik.',
      },
    ],
  }),
})

function ProductDetailRoute() {
  const { id } = Route.useParams()
  const { status, data, error } = useJson<RecommendationsData>(
    'recommendations.json',
  )
  const { products: storedProducts, ready: productsReady } = useProducts()
  const productId = Number(id)
  const recommendedProductCandidate = Number.isSafeInteger(productId)
    ? data?.products.find((item) => item.id === productId)
    : undefined
  const recommendedProduct =
    recommendedProductCandidate &&
    !isServiceCategory(recommendedProductCandidate.category)
      ? recommendedProductCandidate
      : undefined
  const storedProduct = productsReady
    ? storedProducts.find((item) => item.id === productId)
    : undefined
  const product =
    recommendedProduct ??
    (storedProduct && !isServiceCategory(storedProduct.category)
      ? {
          id: storedProduct.id,
          name: storedProduct.name,
          category: storedProduct.category,
          subcategory:
            storedProduct.specifications['Subkategori'] ??
            storedProduct.category,
          brand: storedProduct.specifications['Merek'] ?? 'UMUM',
          description: storedProduct.description,
          price_estimate: storedProduct.price,
        }
      : undefined)

  if (status === 'loading') {
    return (
      <main className="product-detail-page min-h-[65vh] bg-white px-8 py-16">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="h-5 w-36 rounded bg-[#E8ECF2]" />
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            <div className="space-y-5">
              <div className="h-12 max-w-md rounded bg-[#E8ECF2]" />
              <div className="h-10 max-w-lg rounded bg-[#E8ECF2]" />
              <div className="h-24 max-w-xl rounded bg-[#E8ECF2]" />
              <div className="h-11 w-72 rounded bg-[#E8ECF2]" />
            </div>
            <div className="min-h-80 rounded-xl bg-[#F3F5F8]" />
          </div>
        </div>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="product-detail-page flex min-h-[60vh] items-center justify-center bg-white px-8 py-16">
        <section className="max-w-lg text-center">
          <h1 className="text-2xl font-semibold text-[#17191D]">
            Katalog belum dapat dimuat
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#626B76]">
            Terjadi kendala saat mengambil data produk. Periksa koneksi aplikasi
            dan pastikan file rekomendasi tersedia.
          </p>
          <p className="mt-2 text-xs text-[#9399A2]">
            {error instanceof Error
              ? error.message
              : 'Kesalahan tidak diketahui.'}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-sm bg-[#0142BC] px-6 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#003495]"
          >
            Kembali ke Beranda
          </Link>
        </section>
      </main>
    )
  }

  if (!product && !productsReady) {
    return (
      <main className="product-detail-page min-h-[60vh] bg-white px-8 py-16">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="h-5 w-36 rounded bg-[#E8ECF2]" />
          <div className="mt-10 h-10 max-w-md rounded bg-[#E8ECF2]" />
          <div className="mt-4 h-24 max-w-xl rounded bg-[#E8ECF2]" />
        </div>
      </main>
    )
  }

  if (!product) {
    return (
      <main className="product-detail-page flex min-h-[60vh] items-center justify-center bg-white px-8 py-16">
        <section className="max-w-lg text-center">
          <p className="text-xs font-bold tracking-[0.16em] text-[#0142BC] rcase">
            Produk tidak ditemukan
          </p>
          <h1 className="mt-3 text-2xl font-semibold text-[#17191D]">
            Produk dengan ID {id} tidak tersedia
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#626B76]">
            Pastikan tautan produk benar atau kembali ke halaman utama katalog.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-sm bg-[#0142BC] px-6 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#003495]"
          >
            Kembali ke Beranda
          </Link>
        </section>
      </main>
    )
  }

  return <ProductDetailPage product={product} recommendations={data} />
}
