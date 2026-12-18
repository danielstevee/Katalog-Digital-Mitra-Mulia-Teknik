import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowUpRight, Search } from 'lucide-react'

import { toProductTitle } from '@/features/product-detail/lib/format'
import { useCatalogProducts } from '@/features/products/lib/useCatalogProducts'

const MAX_RESULTS = 8

export default function ProductSearch() {
  const navigate = useNavigate()
  const { products, isLoading, error } = useCatalogProducts()
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const trimmed = query.trim()
  const results = useMemo(() => {
    const q = trimmed.toLowerCase()
    if (!q) return []

    const matches = products.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    )

    matches.sort(
      (a, b) =>
        Number(b.name.toLowerCase().includes(q)) -
        Number(a.name.toLowerCase().includes(q)),
    )

    return matches.slice(0, MAX_RESULTS)
  }, [products, trimmed])

  const showDropdown = isOpen && trimmed.length > 0

  useEffect(() => {
    if (!showDropdown) return

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [showDropdown])

  const closeAndClear = () => {
    setQuery('')
    setIsOpen(false)
  }

  const goToProduct = (id: number) => {
    closeAndClear()
    void navigate({ to: '/products/$id', params: { id: String(id) } })
  }

  return (
    <div ref={containerRef} className="relative max-[820px]:hidden">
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
          className="scroll-thin absolute top-[44px] right-0 z-50 max-h-[360px] w-[340px] max-w-[calc(100vw-2rem)] overflow-y-auto border border-[var(--line)] bg-white"
        >
          {isLoading ? (
            <p className="m-0 px-4 py-4 text-sm text-[var(--sea-ink-soft)]">
              Memuat produk...
            </p>
          ) : error ? (
            <p className="m-0 px-4 py-4 text-sm text-[#B42318]" role="alert">
              Gagal memuat produk.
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
