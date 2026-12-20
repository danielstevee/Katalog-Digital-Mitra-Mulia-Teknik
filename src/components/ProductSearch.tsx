import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowUpRight, Search } from 'lucide-react'

import { toProductTitle } from '@/features/product-detail/lib/format'
import { useCatalogProducts } from '@/features/products/lib/useCatalogProducts'

const MAX_RESULTS = 8

type SearchResult = {
  id: number
  name: string
  category: string
}

type SemanticSearchResponse = {
  success: boolean
  message?: string
  data?: {
    results?: Array<{
      db_id?: number | null
      name?: string | null
      brand?: string | null
      part_type?: string | null
    }>
  }
}

function searchLocally(
  products: ReturnType<typeof useCatalogProducts>['products'],
  query: string,
): SearchResult[] {
  const terms = query.toLocaleLowerCase('id').split(/\s+/).filter(Boolean)
  return products
    .map((product) => {
      const name = product.name.toLocaleLowerCase('id')
      const category = product.category.toLocaleLowerCase('id')
      const description = product.description.toLocaleLowerCase('id')
      const score = terms.reduce(
        (total, term) =>
          total +
          Number(name.includes(term)) * 3 +
          Number(category.includes(term)) * 2 +
          Number(description.includes(term)),
        0,
      )
      return { product, score }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map(({ product }) => ({
      id: product.id,
      name: product.name,
      category: product.category,
    }))
}

export default function ProductSearch() {
  const navigate = useNavigate()
  const { products } = useCatalogProducts()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  const trimmed = query.trim()
  const showDropdown = isOpen && trimmed.length > 0

  useEffect(() => {
    if (!trimmed) {
      setResults([])
      setSearchError(null)
      setIsSearching(false)
      return
    }

    const controller = new AbortController()
    setIsSearching(true)
    setSearchError(null)

    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          q: trimmed,
          limit: String(MAX_RESULTS),
        })
        const response = await fetch(
          `/api/v1/ai/search/semantic?${params.toString()}`,
          { signal: controller.signal },
        )
        const payload = (await response.json()) as SemanticSearchResponse
        if (!response.ok || !payload.success) {
          throw new Error(payload.message || 'Pencarian AI tidak tersedia.')
        }

        const semanticResults = (payload.data?.results ?? [])
          .filter(
            (item) =>
              Number.isInteger(item.db_id) &&
              Number(item.db_id) > 0 &&
              typeof item.name === 'string' &&
              item.name.length > 0,
          )
          .slice(0, MAX_RESULTS)
          .map((item) => ({
            id: Number(item.db_id),
            name: item.name as string,
            category: [item.brand, item.part_type].filter(Boolean).join(' · '),
          }))

        if (!controller.signal.aborted) {
          setResults(
            semanticResults.length > 0
              ? semanticResults
              : searchLocally(products, trimmed),
          )
          setSearchError(null)
        }
      } catch {
        if (controller.signal.aborted) return
        const localResults = searchLocally(products, trimmed)
        setResults(localResults)
        setSearchError(
          localResults.length === 0
            ? 'Pencarian AI sedang tidak tersedia dan tidak ada kecocokan kata di katalog.'
            : null,
        )
      } finally {
        if (!controller.signal.aborted) setIsSearching(false)
      }
    }, 250)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [products, trimmed])

  useEffect(() => {
    if (!showDropdown) return

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('[data-product-search]')) setIsOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [showDropdown])

  const closeAndClear = () => {
    setQuery('')
    setResults([])
    setIsOpen(false)
  }

  const goToProduct = (id: number) => {
    closeAndClear()
    void navigate({ to: '/products/$id', params: { id: String(id) } })
  }

  return (
    <div data-product-search className="relative max-[820px]:hidden">
      <label className="flex h-[38px] items-center gap-2 border border-[var(--line)] px-2.5 text-[var(--sea-ink-soft)] transition-colors focus-within:border-[var(--brand-blue)]">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setIsOpen(true)
          }}
          onFocus={() => {
            if (trimmed) setIsOpen(true)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false)
              event.currentTarget.blur()
            }
            if (event.key === 'Enter' && results[0]) {
              event.preventDefault()
              goToProduct(results[0].id)
            }
          }}
          placeholder="Cari produk atau kebutuhan industri..."
          aria-label="Cari produk"
          aria-expanded={showDropdown}
          aria-controls="header-product-search-results"
          autoComplete="off"
          className="w-32 border-0 bg-transparent text-sm text-[var(--sea-ink)] outline-none placeholder:text-[var(--sea-ink-soft)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--brand-blue)] max-[1000px]:w-[100px]"
        />
      </label>

      {showDropdown && (
        <div
          id="header-product-search-results"
          role="listbox"
          aria-label="Hasil pencarian produk"
          className="scroll-thin dropdown-in absolute top-[44px] right-0 z-50 max-h-[360px] w-[340px] max-w-[calc(100vw-2rem)] overflow-y-auto border border-[var(--line)] bg-white"
        >
          {isSearching ? (
            <p className="m-0 px-4 py-4 text-sm text-[var(--sea-ink-soft)]">
              Mencari produk...
            </p>
          ) : searchError ? (
            <p className="m-0 px-4 py-4 text-sm text-[#B42318]" role="alert">
              {searchError}
            </p>
          ) : results.length === 0 ? (
            <p className="m-0 px-4 py-4 text-sm text-[var(--sea-ink-soft)]">
              Produk tidak ditemukan.
            </p>
          ) : (
            results.map((item) => (
              <Link
                key={item.id}
                to="/products/$id"
                params={{ id: String(item.id) }}
                role="option"
                onClick={closeAndClear}
                className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 text-left text-sm text-[var(--sea-ink)] no-underline transition-colors last:border-b-0 hover:bg-[var(--link-bg-hover)] hover:text-[var(--sea-ink)]"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">
                    {toProductTitle(item.name)}
                  </span>
                  <span className="truncate text-xs text-[var(--sea-ink-soft)]">
                    {toProductTitle(item.category)}
                  </span>
                </span>
                <ArrowUpRight
                  size={14}
                  className="shrink-0 text-[var(--brand-blue)]"
                  aria-hidden="true"
                />
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  )
}
