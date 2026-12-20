import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  Search,
} from 'lucide-react'

import { toProductTitle } from '@/features/product-detail/lib/format'
import { useCatalogProducts } from '@/features/products/lib/useCatalogProducts'
import { handleProductImageError, productImageRef } from '@/lib/image'

const ALL_CATEGORIES = 'all'

const chipClass =
  'cursor-pointer border px-4 py-[9px] text-sm transition-colors'

const scrollAreaClass =
  'mt-8 flex gap-4 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-thin mx-[calc(var(--page-gutter)*-1)] px-[max(calc((100vw_-_340px)/2),11vw)] pb-2 [scroll-padding-inline:max(calc((100vw_-_340px)/2),11vw)] min-[820px]:mx-0 min-[820px]:grid min-[820px]:grid-cols-2 min-[820px]:gap-6 min-[820px]:max-h-[624px] min-[820px]:grid-auto-rows-[300px] min-[820px]:overflow-y-auto min-[820px]:overflow-x-hidden min-[820px]:overscroll-contain min-[820px]:px-0 min-[820px]:pb-0 min-[820px]:pr-3.5 min-[820px]:snap-none min-[820px]:[scroll-padding-inline:0px]'

const swipeItemClass =
  'max-[820px]:w-[78vw] max-[820px]:max-w-[340px] max-[820px]:shrink-0 max-[820px]:snap-start'

const swipeHintClass =
  'mb-0 mt-3 flex items-center justify-between gap-3 text-[13px] text-[var(--sea-ink-soft)] min-[820px]:hidden'

function toCategoryLabel(category: string): string {
  return toProductTitle(category.replaceAll('_', ' '))
}

export default function ProductShowcase() {
  const { products, isLoading, error, retry } = useCatalogProducts()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(ALL_CATEGORIES)

  const categories = useMemo(
    () =>
      Array.from(new Set(products.map((item) => item.category))).sort((a, b) =>
        a.localeCompare(b, 'id'),
      ),
    [products],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()

    return products.filter(
      (item) =>
        (category === ALL_CATEGORIES || item.category === category) &&
        (!q ||
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)),
    )
  }, [products, query, category])

  return (
    <section
      id="produk"
      className="pt-[72px] max-[820px]:pt-14"
      aria-labelledby="produk-kami-title"
    >
      <h2
        id="produk-kami-title"
        className="mb-3.5 mt-0 text-center text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.1] tracking-[-0.02em] text-[var(--sea-ink)] max-[820px]:text-[30px]"
      >
        Produk Kami
      </h2>
      <p className="mx-auto max-w-[560px] text-center text-[15px] leading-[1.7] text-[var(--sea-ink)]">
        Temukan berbagai pilihan komponen dan perlengkapan kompresor untuk
        memenuhi kebutuhan industri Anda.
      </p>

      <label className="mt-7 flex h-[52px] items-center gap-3 border border-[rgba(17,24,39,0.35)] bg-white px-[18px] text-[#6b7280] transition-[border-color,box-shadow] focus-within:border-[var(--brand-blue)] focus-within:shadow-[0_0_0_3px_rgba(1,66,188,0.12)]">
        <Search size={20} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari produk yang Anda butuhkan..."
          aria-label="Cari produk"
          className="w-full border-0 bg-transparent text-base text-[var(--sea-ink)] outline-none placeholder:text-[#9aa1ab]"
        />
      </label>

      <p className="mb-3 mt-7 text-[15px] text-[var(--sea-ink)]">
        Kategori Produk
      </p>
      <div
        className="flex flex-wrap gap-2.5"
        role="group"
        aria-label="Kategori produk"
      >
        <button
          type="button"
          aria-pressed={category === ALL_CATEGORIES}
          onClick={() => setCategory(ALL_CATEGORIES)}
          className={`${chipClass} ${
            category === ALL_CATEGORIES
              ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white'
              : 'border-[rgba(17,24,39,0.3)] bg-white text-[var(--sea-ink)] hover:border-[var(--brand-blue)] hover:text-[var(--brand-blue)]'
          }`}
        >
          Semua Produk
        </button>
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
            className={`${chipClass} ${
              category === item
                ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white'
                : 'border-[rgba(17,24,39,0.3)] bg-white text-[var(--sea-ink)] hover:border-[var(--brand-blue)] hover:text-[var(--brand-blue)]'
            }`}
          >
            {toCategoryLabel(item)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className={scrollAreaClass} aria-hidden="true">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className={`skeleton pointer-events-none grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] overflow-hidden border border-[var(--line)] bg-white min-[820px]:h-full max-[820px]:grid-cols-1 ${swipeItemClass}`}
            >
              <div className="min-h-[200px] bg-[#eef2f7]" />
              <div className="flex flex-col gap-3 border-l border-[var(--line)] p-6 max-[820px]:border-l-0 max-[820px]:border-t max-[820px]:border-t-[var(--line)] [&>span]:block [&>span]:h-3 [&>span]:bg-[#eef2f7] [&>span:first-child]:h-[18px] [&>span:first-child]:w-[65%] [&>span:nth-child(2)]:w-full [&>span:last-child]:w-[80%]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          className="mt-8 flex flex-col items-center gap-2 border border-[var(--line)] bg-white px-6 py-10 text-center"
          role="alert"
        >
          <span
            className="grid size-11 place-items-center rounded-full bg-[#FEF3F2] text-[#D92D20]"
            aria-hidden="true"
          >
            <AlertCircle size={22} />
          </span>
          <p className="m-0 mt-1 text-[15px] font-semibold text-[var(--sea-ink)]">
            Gagal memuat produk dari server.
          </p>
          <p className="m-0 max-w-md text-[13px] leading-6 text-[var(--sea-ink-soft)]">
            {error.message}
          </p>
          <button
            type="button"
            onClick={retry}
            className="btn-sweep mt-3 inline-flex cursor-pointer items-center gap-2 bg-[var(--brand-blue)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)]"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-8 py-9 text-center text-[var(--sea-ink-soft)]">
          {products.length === 0
            ? 'Belum ada produk di katalog.'
            : 'Produk tidak ditemukan. Coba kata kunci atau kategori lain.'}
        </p>
      ) : (
        <div>
          <div className="relative">
            <div className={`${scrollAreaClass} stagger-list`}>
              {filtered.map((item) => (
                <Link
                  key={item.id}
                  to="/products/$id"
                  params={{ id: String(item.id) }}
                  className={`group grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] overflow-hidden border border-[var(--line)] bg-white text-[var(--sea-ink)] no-underline transition duration-300 ease-[var(--ease-expo)] hover:-translate-y-1 hover:border-[var(--brand-blue)] hover:bg-[var(--brand-blue)] hover:text-white max-[820px]:grid-cols-1 ${swipeItemClass}`}
                >
                  <div className="flex items-center justify-center bg-[#f4f7fb] p-[18px] transition-colors group-hover:bg-transparent">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      loading="lazy"
                      onError={handleProductImageError}
                      ref={productImageRef}
                      className="block max-h-[200px] w-full object-contain transition-transform duration-500 ease-[var(--ease-expo)] group-hover:scale-105 max-[820px]:max-h-[160px]"
                    />
                  </div>
                  <div className="flex flex-col border-l border-[var(--line)] px-6 py-[22px] transition-colors group-hover:border-l-white/30 max-[820px]:border-l-0 max-[820px]:border-t max-[820px]:border-t-[var(--line)] max-[820px]:group-hover:border-t-white/30">
                    <h3 className="mb-2.5 mt-0 line-clamp-2 text-[19px] font-medium leading-[1.3]">
                      {toProductTitle(item.name)}
                    </h3>
                    <p className="mb-4 mt-0 line-clamp-5 text-justify text-[13.5px] leading-[1.7] text-[var(--sea-ink-soft)] transition-colors group-hover:text-white/90">
                      {item.description}
                    </p>
                    <span className="mt-auto inline-flex w-fit items-center gap-1.5 -ml-3.5 px-3.5 py-[7px] text-sm font-semibold text-[var(--sea-ink)] transition-colors group-hover:bg-white group-hover:text-[var(--brand-blue)]">
                      Lihat Produk
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
            <div
              className="pointer-events-none absolute inset-y-0 right-[calc(var(--page-gutter)*-1)] w-12 bg-gradient-to-l from-white to-transparent min-[820px]:hidden"
              aria-hidden="true"
            />
          </div>
          <p className={swipeHintClass}>
            <span>
              <span className="font-semibold text-[var(--sea-ink)]">
                {filtered.length}
              </span>{' '}
              produk
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--brand-blue)]">
              Geser untuk lihat lainnya
              <ArrowRight size={14} aria-hidden="true" />
            </span>
          </p>
        </div>
      )}
    </section>
  )
}
