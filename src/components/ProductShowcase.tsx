import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Search } from 'lucide-react'

import type { RecommendationsData } from '../features/admin-dashboard/lib/types'
import { useJson } from '../features/admin-dashboard/lib/useJson'
import { toProductTitle } from '../features/product-detail/lib/format'
import { useProducts } from '../features/products/lib/store'

const PRODUCT_IMAGE = '/PREFILTER AFTERFILTER ECOAIR-Photoroom 1.png'
const ALL_CATEGORIES = 'all'

type ShowcaseProduct = {
  id: number
  name: string
  subcategory: string
  description: string
  imageUrl: string
}

const CATEGORY_LABELS: Record<string, string> = {
  'PREFILTER AFTERFILTER': 'Prefilter',
  'OIL FILTER': 'Oil Filter',
  'SPAREPART MEREK': 'Sparepart Merek',
  'SPAREPART CONTROLLER': 'Sparepart Controller',
  'UNIT KOMPRESOR': 'Unit Kompresor',
}

function toCategoryLabel(subcategory: string): string {
  return (
    CATEGORY_LABELS[subcategory] ??
    toProductTitle(subcategory.replaceAll('_', ' '))
  )
}

export default function ProductShowcase() {
  const { status, data } = useJson<RecommendationsData>('recommendations.json')
  const { products: storedProducts, ready: storeReady } = useProducts()
  const [query, setQuery] = useState('')
  const [subcategory, setSubcategory] = useState(ALL_CATEGORIES)

  const products = useMemo<ShowcaseProduct[]>(() => {
    const fromJson: ShowcaseProduct[] = (data?.products ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      subcategory: item.subcategory,
      description: item.description,
      imageUrl: PRODUCT_IMAGE,
    }))

    const knownIds = new Set(fromJson.map((item) => item.id))
    const fromStore: ShowcaseProduct[] = storeReady
      ? storedProducts
          .filter(
            (item) => item.status === 'published' && !knownIds.has(item.id),
          )
          .map((item) => ({
            id: item.id,
            name: item.name,
            subcategory: item.specifications['Subkategori'] ?? item.category,
            description: item.description,
            imageUrl: item.image_url ?? PRODUCT_IMAGE,
          }))
      : []

    return [...fromJson, ...fromStore]
  }, [data, storeReady, storedProducts])

  const categories = useMemo(
    () =>
      Array.from(new Set(products.map((item) => item.subcategory))).sort(
        (a, b) => a.localeCompare(b, 'id'),
      ),
    [products],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()

    return products.filter(
      (item) =>
        (subcategory === ALL_CATEGORIES || item.subcategory === subcategory) &&
        (!q ||
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)),
    )
  }, [products, query, subcategory])

  const isLoading = status === 'loading' && !storeReady

  return (
    <section
      id="produk"
      className="showcase"
      aria-labelledby="produk-kami-title"
    >
      <h2 id="produk-kami-title" className="showcase-heading">
        Produk Kami
      </h2>
      <p className="showcase-subheading">
        Temukan berbagai pilihan komponen dan perlengkapan kompresor untuk
        memenuhi kebutuhan industri Anda.
      </p>

      <label className="showcase-search">
        <Search size={20} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari produk yang Anda butuhkan..."
          aria-label="Cari produk"
        />
      </label>

      <p className="showcase-label">Kategori Produk</p>
      <div className="showcase-chips" role="group" aria-label="Kategori produk">
        <button
          type="button"
          className={`showcase-chip${
            subcategory === ALL_CATEGORIES ? ' is-active' : ''
          }`}
          aria-pressed={subcategory === ALL_CATEGORIES}
          onClick={() => setSubcategory(ALL_CATEGORIES)}
        >
          Semua Produk
        </button>
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={`showcase-chip${
              subcategory === item ? ' is-active' : ''
            }`}
            aria-pressed={subcategory === item}
            onClick={() => setSubcategory(item)}
          >
            {toCategoryLabel(item)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="showcase-grid" aria-hidden="true">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="showcase-card is-skeleton">
              <div className="showcase-skeleton-media" />
              <div className="showcase-skeleton-body">
                <span />
                <span />
                <span />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="showcase-empty">
          Produk tidak ditemukan. Coba kata kunci atau kategori lain.
        </p>
      ) : (
        <div className="showcase-grid">
          {filtered.map((item) => (
            <Link
              key={item.id}
              to="/products/$id"
              params={{ id: String(item.id) }}
              className="showcase-card"
            >
              <div className="showcase-card-media">
                <img src={item.imageUrl} alt={item.name} loading="lazy" />
              </div>
              <div className="showcase-card-body">
                <h3 className="showcase-card-title">
                  {toProductTitle(item.name)}
                </h3>
                <p className="showcase-card-description">{item.description}</p>
                <span className="showcase-card-cta">
                  Lihat Produk
                  <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
