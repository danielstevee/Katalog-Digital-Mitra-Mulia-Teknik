import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { RefreshCw } from 'lucide-react'

import ProductDetailPage from '@/features/product-detail/ProductDetailPage'
import { getProductDetailFn } from '@/features/products/lib/server'

export const Route = createFileRoute('/products/$id')({
  component: ProductDetailRoute,
  pendingComponent: ProductDetailPending,
  pendingMs: 120,
  pendingMinMs: 300,
  notFoundComponent: ProductNotFound,
  errorComponent: ProductDetailError,
  loader: async ({ params }) => {
    const productId = /^\d+$/.test(params.id) ? Number(params.id) : NaN
    if (!Number.isSafeInteger(productId) || productId < 1) throw notFound()

    const detail = await getProductDetailFn({ data: productId })
    if (!detail) throw notFound()

    return detail
  },
  head: ({ params }) => ({
    meta: [
      { title: `Detail Produk #${params.id} - CV. Mitra Mulia Teknik` },
      {
        name: 'description',
        content:
          'Informasi produk dan rekomendasi produk terkait dari CV. Mitra Mulia Teknik.',
      },
    ],
  }),
})

function ProductDetailRoute() {
  const { product, recommendations, feedbacks } = Route.useLoaderData()

  return (
    <ProductDetailPage
      product={product}
      recommendations={recommendations}
      feedbacks={feedbacks}
    />
  )
}

function ProductDetailPending() {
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

function ProductNotFound() {
  return (
    <main className="product-detail-page flex min-h-[60vh] items-center justify-center bg-white px-8 py-16">
      <section className="max-w-lg text-center">
        <p className="m-0 text-[52px] leading-none font-semibold text-[var(--brand-blue)]">
          404
        </p>
        <h1 className="mt-4 text-2xl font-semibold text-[#17191D]">
          Produk tidak ditemukan
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#626B76]">
          Produk yang Anda cari tidak tersedia di katalog. Periksa kembali atau
          pilih produk lain yang tersedia.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center rounded-sm bg-[#0142BC] px-6 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#003495]"
          >
            Kembali ke Beranda
          </Link>
          <a
            href="/#produk"
            className="inline-flex items-center rounded-sm border border-[var(--line)] bg-white px-6 py-3 text-sm font-semibold text-[#17191D] no-underline transition-colors hover:border-[#0142BC] hover:text-[#0142BC]"
          >
            Lihat Produk Lain
          </a>
        </div>
      </section>
    </main>
  )
}

function ProductDetailError({
  error,
  reset,
}: {
  error: unknown
  reset: () => void
}) {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : ''

  return (
    <main className="product-detail-page flex min-h-[60vh] items-center justify-center bg-white px-8 py-16">
      <section className="max-w-lg text-center">
        <h1 className="text-2xl font-semibold text-[#17191D]">
          Katalog belum dapat dimuat
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#626B76]">
          Terjadi kendala saat mengambil data produk dari backend. Coba lagi
          beberapa saat lagi.
        </p>
        {message && <p className="mt-2 text-xs text-[#9399A2]">{message}</p>}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-[#0142BC] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#003495]"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Coba lagi
          </button>
          <Link
            to="/"
            className="inline-flex items-center rounded-sm border border-[var(--line)] bg-white px-6 py-3 text-sm font-semibold text-[#17191D] no-underline transition-colors hover:border-[#0142BC] hover:text-[#0142BC]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </section>
    </main>
  )
}
