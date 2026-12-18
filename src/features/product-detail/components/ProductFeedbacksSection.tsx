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

function StarRow({
  rating,
  size = 15,
}: {
  rating: number
  size?: number
}) {
  const filledCount = Math.round(rating)

  return (
    <span
      className="inline-flex items-center gap-0.5 text-[#F59E0B]"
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

  const filteredFeedbacks =
    activeFilter === 'all'
      ? feedbacks
      : feedbacks.filter((item) => clampRating(item.rating) === activeFilter)

  return (
    <section
      aria-labelledby="product-feedbacks-title"
      className="border-b border-[#ECEDEF] py-10 sm:py-14"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2
            id="product-feedbacks-title"
            className="text-2xl font-semibold tracking-tight text-[#16181D] sm:text-3xl"
          >
            Ulasan Pelanggan
          </h2>
          <p className="mt-2 max-w-[60ch] text-sm leading-6 text-[#5F6368] sm:text-[15px]">
            Pengalaman pelanggan dari transaksi terverifikasi untuk produk ini.
          </p>
        </div>

        {showFilter && (
          <div
            role="tablist"
            aria-label="Filter ulasan berdasarkan bintang"
            className="inline-flex w-fit divide-x divide-[#D8DEE6] border border-[#D8DEE6] bg-white"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'all'}
              onClick={() => setActiveFilter('all')}
              className={`cursor-pointer px-3.5 py-2 text-[13px] font-medium tabular-nums transition-colors duration-150 ${
                activeFilter === 'all'
                  ? 'bg-[#0142BC] text-white'
                  : 'bg-white text-[#252A31] hover:bg-[#F3F6FB] hover:text-[#0142BC]'
              }`}
            >
              Semua ({total})
            </button>
            {availableLevels.map((level) => (
              <button
                key={level}
                type="button"
                role="tab"
                aria-selected={activeFilter === level}
                onClick={() => setActiveFilter(level)}
                className={`cursor-pointer px-3 py-2 text-[13px] font-medium tabular-nums transition-colors duration-150 ${
                  activeFilter === level
                    ? 'bg-[#0142BC] text-white'
                    : 'bg-white text-[#252A31] hover:bg-[#F3F6FB] hover:text-[#0142BC]'
                }`}
              >
                {level} Bintang
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12">
        <aside
          aria-label="Ringkasan penilaian produk"
          className="border border-[#E5E7EB] border-t-[3px] border-t-[#0142BC] bg-[#F8FAFC] p-6 lg:sticky lg:top-24 lg:self-start"
        >
          <div className="flex items-baseline gap-1.5">
            <span className="text-5xl leading-none font-semibold tracking-tight text-[#16181D] tabular-nums">
              {average.toFixed(1)}
            </span>
            <span className="text-base font-medium text-[#5F6368] tabular-nums">
              / 5
            </span>
          </div>

          <div className="mt-3">
            <StarRow rating={average} size={17} />
          </div>

          <p className="mt-2 text-[13px] leading-5 text-[#5F6368] tabular-nums">
            Berdasarkan {total} ulasan terverifikasi
          </p>

          <div className="mt-5 space-y-2.5 border-t border-[#E5E7EB] pt-5">
            {RATING_LEVELS.map((level) => {
              const count = distribution[level]
              const percent = total > 0 ? (count / total) * 100 : 0

              return (
                <div
                  key={level}
                  className="grid grid-cols-[34px_minmax(0,1fr)_28px] items-center gap-3"
                >
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#3B424D] tabular-nums">
                    {level}
                    <Star
                      size={12}
                      strokeWidth={1.6}
                      fill="currentColor"
                      className="text-[#F59E0B]"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="block h-1.5 overflow-hidden bg-[#E5EAF2]">
                    <span
                      className="block h-full bg-[#0142BC] transition-[width] duration-200"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span className="text-right text-[13px] text-[#5F6368] tabular-nums">
                    {count}
                  </span>
                </div>
              )
            })}
          </div>
        </aside>

        <div className="divide-y divide-[#E5E7EB] border-t border-[#E5E7EB] lg:self-start">
          {filteredFeedbacks.map((item) => {
            const categoryLabel =
              CATEGORY_LABELS[item.category] ?? item.category

            return (
              <article key={item.id} className="py-6 first:pt-5 last:pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2.5">
                    <StarRow rating={item.rating} size={15} />
                    <span className="text-[13px] font-semibold text-[#17191D] tabular-nums">
                      {item.rating.toFixed(1)}
                    </span>
                  </div>
                  <time
                    dateTime={item.created_at}
                    className="text-[13px] text-[#5F6368] tabular-nums"
                  >
                    {shortDate(item.created_at)}
                  </time>
                </div>

                <p className="mt-3 max-w-[65ch] text-sm leading-7 whitespace-pre-line text-[#252A31] sm:text-[15px]">
                  {item.message}
                </p>

                <div className="mt-4 flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#EEF3FF] text-[13px] font-semibold text-[#0142BC]"
                  >
                    {getInitials(item.customer_name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#17191D]">
                      {item.customer_name}
                    </p>
                    <p className="text-[13px] text-[#5F6368]">
                      Transaksi {categoryLabel.toLowerCase()} terverifikasi
                    </p>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
