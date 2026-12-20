import { useState } from 'react'
import { Star } from 'lucide-react'
import type {
  ProductFeedback,
  ProductFeedbackCategory,
} from '@/features/products/lib/types'
import { shortDate } from '@/features/review-links/lib/format'

interface ProductFeedbacksSectionProps {
  feedbacks: ProductFeedback[]
}

type RatingFilter = 'all' | 5 | 4 | 3 | 2 | 1

const RATING_LEVELS = [5, 4, 3, 2, 1] as const

// Partial agar kategori tak dikenal dari server tetap punya fallback teks.
const CATEGORY_LABELS: Partial<Record<ProductFeedbackCategory, string>> = {
  purchase: 'Pembelian',
  rental: 'Penyewaan',
  service: 'Servis',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return parts
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toUpperCase())
    .join('')
}

function clampRating(value: number): number {
  return Math.max(1, Math.min(5, Math.round(value)))
}

function StarRow({ rating, size = 15 }: { rating: number; size?: number }) {
  const filledCount = Math.round(rating)

  return (
    <span
      className="inline-flex items-center gap-[2px] text-warning"
      aria-label={`Rating ${rating.toFixed(1)} dari 5`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={size}
          strokeWidth={1.6}
          fill={index < filledCount ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}

export default function ProductFeedbacksSection({
  feedbacks,
}: ProductFeedbacksSectionProps) {
  const [activeFilter, setActiveFilter] = useState<RatingFilter>('all')

  if (feedbacks.length === 0) return null

  const total = feedbacks.length
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  }

  let ratingSum = 0
  for (const item of feedbacks) {
    const level = clampRating(item.rating) as 1 | 2 | 3 | 4 | 5
    distribution[level] += 1
    ratingSum += item.rating
  }

  const average = ratingSum / total
  const availableLevels = RATING_LEVELS.filter(
    (level) => distribution[level] > 0,
  )
  const showFilter = availableLevels.length > 1
  const ratingFilters: { value: RatingFilter; label: string }[] = [
    { value: 'all', label: `Semua (${total})` },
    ...availableLevels.map((level) => ({
      value: level,
      label: `Bintang ${level}`,
    })),
  ]

  const filteredFeedbacks =
    activeFilter === 'all'
      ? feedbacks
      : feedbacks.filter((item) => clampRating(item.rating) === activeFilter)

  return (
    <section
      aria-labelledby="product-feedbacks-title"
      className="border-b border-[#ECEDEF] py-10 sm:py-14"
    >
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2
            id="product-feedbacks-title"
            className="text-2xl font-semibold text-[#16181D] sm:text-3xl"
          >
            Ulasan Pelanggan
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5F6368]">
            Pengalaman pelanggan dari transaksi terverifikasi untuk produk ini.
          </p>
        </div>
      </div>

      <div className="mt-11 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-stretch gap-14 max-[900px]:mt-9 max-[900px]:grid-cols-1 max-[900px]:gap-7">
        <aside
          aria-label="Ringkasan penilaian produk"
          className="border border-[var(--line)] bg-white p-6"
        >
          <div className="flex items-baseline gap-1.5">
            <span className="text-5xl leading-none font-normal tracking-[-0.02em] text-[var(--sea-ink)] tabular-nums">
              {average.toFixed(1)}
            </span>
            <span className="text-base font-normal text-[var(--sea-ink-soft)] tabular-nums">
              / 5
            </span>
          </div>

          <div className="mt-3">
            <StarRow rating={average} size={17} />
          </div>

          <p className="mt-2 text-[13px] leading-5 text-[var(--sea-ink-soft)] tabular-nums">
            Berdasarkan {total} ulasan terverifikasi
          </p>

          <div className="mt-5 space-y-3 border-t border-[var(--line)] pt-5">
            {RATING_LEVELS.map((level) => {
              const count = distribution[level]
              const percent = total > 0 ? (count / total) * 100 : 0

              return (
                <div
                  key={level}
                  className="grid grid-cols-[44px_minmax(0,1fr)_56px] items-center gap-3.5"
                >
                  <span className="inline-flex items-center gap-1 text-sm text-[var(--sea-ink-soft)] tabular-nums [&_svg]:text-warning">
                    {level}
                    <Star
                      size={14}
                      strokeWidth={1.5}
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="block h-2.5 overflow-hidden rounded-[999px]! bg-[#eef2f7]">
                    <span
                      className="block h-full rounded-[999px]! bg-warning transition-[width] duration-200"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span className="text-right text-[13px] text-[var(--sea-ink-soft)] tabular-nums">
                    {count}
                  </span>
                </div>
              )
            })}
          </div>
        </aside>

        <div className="relative min-w-0">
          <div className="flex min-w-0 flex-col gap-6 max-[900px]:gap-5 min-[901px]:absolute min-[901px]:inset-0">
            {showFilter && (
              <div
                className="flex flex-wrap gap-2.5"
                role="group"
                aria-label="Filter ulasan berdasarkan bintang"
              >
                {ratingFilters.map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={activeFilter === filter.value}
                    onClick={() => setActiveFilter(filter.value)}
                    className={`btn-sweep cursor-pointer border px-4 py-[9px] text-sm transition-colors ${
                      activeFilter === filter.value
                        ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white'
                        : 'border-[rgba(17,24,39,0.3)] bg-white text-[var(--sea-ink)] hover:border-[var(--brand-blue)] hover:text-[var(--brand-blue)]'
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            )}

            <div className="scroll-thin flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain pb-3 min-[901px]:min-h-0 min-[901px]:flex-1">
              {filteredFeedbacks.map((item) => {
                const categoryLabel =
                  CATEGORY_LABELS[item.category] ?? item.category

                return (
                  <article
                    key={item.id}
                    className="btn-sweep group flex w-[calc(50%_-_0.625rem)] shrink-0 snap-start flex-col border border-[var(--line)] bg-white p-6 text-[var(--sea-ink)] transition duration-300 ease-[var(--ease-expo)] hover:-translate-y-0.5 hover:border-[var(--brand-blue)] hover:bg-[var(--brand-blue)] hover:text-white max-[900px]:w-[min(85vw,340px)]"
                  >
                    <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
                      <p className="m-0 text-left text-[15px] leading-[1.75] whitespace-pre-line text-[var(--sea-ink-soft)] transition-colors duration-200 group-hover:text-white/95">
                        “{item.message}”
                      </p>
                      <p className="mt-2 text-xs text-[var(--sea-ink-soft)] tabular-nums transition-colors duration-200 group-hover:text-white/75">
                        {categoryLabel} · {shortDate(item.created_at)}
                      </p>
                    </div>

                    <div className="mt-6 flex shrink-0 items-center gap-3 border-t border-[var(--line)] pt-4 transition-colors duration-200 group-hover:border-white/20">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#eef2f7] text-xs font-semibold text-[var(--brand-blue)] transition-colors duration-200 group-hover:bg-white/15 group-hover:text-white"
                      >
                        {getInitials(item.customer_name)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="m-0 truncate text-[15px] font-semibold">
                          {item.customer_name}
                        </h3>
                        <div className="mt-0.5 flex items-center gap-2">
                          <StarRow rating={item.rating} size={14} />
                          <span className="text-xs text-[var(--sea-ink-soft)] tabular-nums transition-colors duration-200 group-hover:text-white/80">
                            {item.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                      <span className="ml-auto text-[10px] whitespace-nowrap text-[var(--sea-ink-soft)] transition-colors duration-200 group-hover:text-white/75">
                        Terverifikasi
                      </span>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
