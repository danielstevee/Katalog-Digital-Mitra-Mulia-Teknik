import { createFileRoute, Link } from '@tanstack/react-router'
import { useJson } from '@/features/admin-dashboard/lib/useJson'
import type { RecommendationsData } from '@/features/admin-dashboard/lib/types'
import ProductDetailPage from '@/features/product-detail/ProductDetailPage'
import { useProducts } from '@/features/products/lib/store'
import { isServiceCategory } from '@/features/products/lib/category'

export const Route = createFileRoute('/products/$id')({
  component: ProductDetailRoute,
  head: ({ params }) => ({
    meta: [
      { title: `Detail Produk #${params.id} - CV. Mitra Mulia Teknik` },
      {
        name: 'description',
        content: 'Informasi produk dan rekomendasi produk terkait dari CV. Mitra Mulia Teknik.',
      },
    ],
  }),
})

type DetailState =
  | { status: 'loading'; product: null; recommendations: []; error: null }
  | { status: 'ready'; product: Product; recommendations: RecommendedProduct[]; error: null }
  | { status: 'error'; product: null; recommendations: []; error: Error }

function ProductDetailRoute() {
  const { id } = Route.useParams()
  const [state, setState] = useState<DetailState>({
    status: 'loading',
    product: null,
    recommendations: [],
    error: null,
  })

  useEffect(() => {
    let active = true
    const productId = Number(id)

    if (!Number.isSafeInteger(productId) || productId < 1) {
      setState({
        status: 'error',
        product: null,
        recommendations: [],
        error: new Error('ID produk tidak valid.'),
      })
      return () => {
        active = false
      }
    }

    setState({ status: 'loading', product: null, recommendations: [], error: null })
    async function loadProduct() {
      try {
        const product = await fetchProduct(productId)
        let recommendations: RecommendedProduct[] = []

        // Recommendations are supplementary; a recommendation failure should
        // not hide a product detail page that loaded successfully.
        try {
          recommendations = await fetchProductRecommendations(productId)
        } catch (recommendationError) {
          console.warn('[product-detail] Gagal memuat rekomendasi:', recommendationError)
        }

        if (active) setState({ status: 'ready', product, recommendations, error: null })
      } catch (error) {
        if (!active) return
        setState({
          status: 'error',
          product: null,
          recommendations: [],
          error: error instanceof Error ? error : new Error('Gagal memuat detail produk.'),
        })
      }
    }

    void loadProduct()

    return () => {
      active = false
    }
  }, [id])

  if (state.status === 'loading') {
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

  if (state.status === 'error') {
    const notFound = state.error instanceof ProductApiError && state.error.status === 404
    return (
      <main className="product-detail-page flex min-h-[60vh] items-center justify-center bg-white px-8 py-16">
        <section className="max-w-lg text-center">
          <h1 className="text-2xl font-semibold text-[#17191D]">
            {notFound ? 'Produk tidak ditemukan' : 'Katalog belum dapat dimuat'}
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#626B76]">
            {notFound
              ? `Produk dengan ID ${id} tidak tersedia.`
              : 'Terjadi kendala saat mengambil data produk dari backend.'}
          </p>
          <p className="mt-2 text-xs text-[#9399A2]">{state.error.message}</p>
          <Link to="/" className="mt-6 inline-flex rounded-sm bg-[#0142BC] px-6 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#003495]">
            Kembali ke Beranda
          </Link>
        </section>
      </main>
    )
  }

  return <ProductDetailPage product={state.product} recommendations={state.recommendations} />
}
