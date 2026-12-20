import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Star } from 'lucide-react'

const scrollAreaClass =
  'mt-[22px] flex gap-5 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-thin mx-[calc(var(--page-gutter)*-1)] px-[max(calc((100vw_-_340px)/2),11vw)] pb-2 [scroll-padding-inline:max(calc((100vw_-_340px)/2),11vw)] md:mx-0 md:grid md:grid-cols-2 md:max-h-[620px] md:overflow-y-auto md:overscroll-contain md:px-0 md:pb-0 md:pr-3.5 md:snap-none'

const swipeItemClass =
  'max-md:w-[78vw] max-md:max-w-[340px] max-md:shrink-0 max-md:snap-start'

const swipeHintClass =
  'mb-0 mt-3 flex items-center justify-between gap-3 text-[13px] text-[var(--sea-ink-soft)] md:hidden'

type RatingFilter = 'all' | 1 | 2 | 3 | 4 | 5

type TestimonialItem = {
  id: number
  customer_name: string
  category: 'service' | 'purchase' | 'rental'
  item_name: string
  rating: number
  message: string
  created_at: string
  verified: true
}

type TestimonialSummary = {
  total: number
  average: number
  distribution: Record<1 | 2 | 3 | 4 | 5, number>
}

type TestimonialResponse = {
  success: boolean
  message: string
  data?: {
    items: TestimonialItem[]
    summary: TestimonialSummary
    pagination: { limit: number; returned: number }
  }
}

const ratingLevels = [5, 4, 3, 2, 1] as const
const formatCount = (value: number) => value.toLocaleString('id-ID')

const categoryLabels: Record<TestimonialItem['category'], string> = {
  service: 'Servis',
  purchase: 'Pembelian',
  rental: 'Penyewaan',
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toUpperCase())
    .join('')
}

function Stars({ rating, size = 15 }: { rating: number; size?: number }) {
  return (
    <span
      className="inline-flex items-center gap-[2px] text-warning"
      aria-label={`Rating ${rating} dari 5`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={size}
          strokeWidth={1.6}
          fill={index < rating ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}

function AnimatedAverage({
  average,
  hasData,
}: {
  average: number
  hasData: boolean
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [started, setStarted] = useState(false)
  const [value, setValue] = useState<number | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element || started) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStarted(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setValue(0)
        setStarted(true)
        observer.disconnect()
      },
      { threshold: 0.4 },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [started])

  useEffect(() => {
    if (!started || !hasData) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(average)
      return
    }

    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 900)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(average * eased)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [started, average, hasData])

  return (
    <span
      ref={ref}
      className="mt-2 text-[44px] font-normal leading-[1.1] tracking-[-0.02em] text-[var(--sea-ink)]"
    >
      {hasData
        ? value === null
          ? average.toFixed(1)
          : value.toFixed(1)
        : '—'}
      /5
    </span>
  )
}

export default function Testimonial() {
  const [activeFilter, setActiveFilter] = useState<RatingFilter>('all')
  const [items, setItems] = useState<TestimonialItem[]>([])
  const [summary, setSummary] = useState<TestimonialSummary>({
    total: 0,
    average: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadTestimonials() {
      setLoading(true)
      setError(null)

      try {
        const query = new URLSearchParams({ limit: '60' })
        if (activeFilter !== 'all') {
          query.set('rating', String(activeFilter))
        }

        const response = await fetch(`/api/v1/testimonials?${query}`, {
          signal: controller.signal,
        })
        const payload = (await response.json()) as TestimonialResponse

        if (!response.ok || !payload.success || !payload.data) {
          throw new Error(payload.message || 'Ulasan gagal dimuat.')
        }

        setItems(payload.data.items)
        setSummary(payload.data.summary)
      } catch (cause) {
        if (cause instanceof Error && cause.name === 'AbortError') return
        setError(
          cause instanceof Error
            ? cause.message
            : 'Terjadi kesalahan saat memuat ulasan.',
        )
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadTestimonials()
    return () => controller.abort()
  }, [activeFilter])

  const ratingFilters: { value: RatingFilter; label: string }[] = [
    { value: 'all', label: `Semua (${formatCount(summary.total)})` },
    { value: 5, label: 'Bintang 5' },
    { value: 4, label: 'Bintang 4' },
    { value: 3, label: 'Bintang 3' },
    { value: 2, label: 'Bintang 2' },
    { value: 1, label: 'Bintang 1' },
  ]

  return (
    <section
      id="testimonial"
      className="pt-24 max-[900px]:pt-16"
      aria-labelledby="testimonial-title"
    >
      <h2
        id="testimonial-title"
        className="mx-auto m-0 text-center text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.15] tracking-[-0.02em] text-[var(--sea-ink)] max-[640px]:text-[28px]"
      >
        Pendapat Anda Berarti Bagi Kami
      </h2>
      <p className="mx-auto mt-3.5 max-w-[560px] text-center text-[15px] leading-[1.7] text-[var(--sea-ink)]">
        Pengalaman pelanggan yang telah bertransaksi bersama Mitra Mulia Teknik.
      </p>

      {/* Ringkasan rating diambil dari seluruh feedback magic link yang valid. */}
      <div className="mt-11 grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.9fr)] items-center gap-14 max-[900px]:mt-9 max-[900px]:grid-cols-1 max-[900px]:gap-7">
        <div className="flex flex-col items-center text-center">
          <Star
            className="text-warning"
            size={72}
            strokeWidth={1}
            fill="currentColor"
            aria-hidden="true"
          />
          <AnimatedAverage
            average={summary.average}
            hasData={summary.total > 0}
          />
          <span className="mt-1.5 text-[15px] text-[var(--sea-ink)]">
            Rating rata-rata pelanggan
          </span>
          <span className="mt-1 text-xs text-[var(--sea-ink-soft)]">
            {formatCount(summary.total)} ulasan terverifikasi
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {ratingLevels.map((level) => {
            const count = summary.distribution[level]
            const percent =
              summary.total > 0 ? (count / summary.total) * 100 : 0

            return (
              <div
                key={level}
                className="grid grid-cols-[44px_minmax(0,1fr)_56px] items-center gap-3.5"
              >
                <span className="inline-flex items-center gap-1 text-sm text-[var(--sea-ink-soft)] [&_svg]:text-warning">
                  {level}
                  <Star
                    size={14}
                    strokeWidth={1.5}
                    fill="currentColor"
                    aria-hidden="true"
                  />
                </span>
                <span className="block h-2.5 overflow-hidden rounded-full bg-[#eef2f7]">
                  <span
                    className="block h-full rounded-[inherit] bg-warning"
                    style={{ width: `${percent}%` }}
                  />
                </span>
                <span className="text-right text-[13px] text-[var(--sea-ink-soft)]">
                  {formatCount(count)}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Filter rating meminta data sesuai filter dari endpoint public. */}
      <div
        className="mt-10 flex flex-wrap gap-2.5 max-[640px]:mt-7"
        role="group"
        aria-label="Filter ulasan"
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

      {loading ? (
        <div className="mt-[22px]" role="status">
          <span className="sr-only">Memuat ulasan pelanggan…</span>
          <div className="grid gap-5 md:grid-cols-2" aria-hidden="true">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="skeleton border border-[var(--line)] bg-white p-6"
              >
                <span className="block h-3.5 w-full bg-[#eef2f7]" />
                <span className="mt-2.5 block h-3.5 w-[88%] bg-[#eef2f7]" />
                <span className="mt-2.5 block h-3.5 w-[60%] bg-[#eef2f7]" />
                <div className="mt-8 flex items-center gap-3 border-t border-[var(--line)] pt-4">
                  <span className="block h-10 w-10 shrink-0 bg-[#eef2f7]" />
                  <div className="flex-1">
                    <span className="block h-3.5 w-32 bg-[#eef2f7]" />
                    <span className="mt-2 block h-3 w-24 bg-[#eef2f7]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <p
          role="status"
          className="mt-[22px] py-9 text-center text-[var(--sea-ink-soft)]"
        >
          {error}
        </p>
      ) : items.length > 0 ? (
        <div>
          <div className="relative">
            <div className={`${scrollAreaClass} stagger-list`}>
              {items.map((item) => (
                <article
                  key={item.id}
                  className={`btn-sweep group flex flex-col justify-between border border-[var(--line)] bg-white p-6 text-[var(--sea-ink)] transition duration-300 ease-[var(--ease-expo)] hover:-translate-y-0.5 hover:border-[var(--brand-blue)] hover:bg-[var(--brand-blue)] hover:text-white ${swipeItemClass}`}
                >
                  <div>
                    <p className="m-0 text-left text-[15px] leading-[1.75] text-[var(--sea-ink-soft)] transition-colors duration-200 group-hover:text-white/95">
                      “{item.message}”
                    </p>
                    <p className="mt-2 text-xs text-[var(--sea-ink-soft)] transition-colors duration-200 group-hover:text-white/75">
                      {categoryLabels[item.category]} · {item.item_name}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-3 border-t border-[var(--line)] pt-4 transition-colors duration-200 group-hover:border-white/20">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#eef2f7] text-xs font-semibold text-[var(--brand-blue)] transition-colors duration-200 group-hover:bg-white/15 group-hover:text-white">
                      {getInitials(item.customer_name)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="m-0 truncate text-[15px] font-semibold">
                        {item.customer_name}
                      </h3>
                      <div className="mt-0.5 flex items-center gap-2">
                        <Stars rating={item.rating} size={14} />
                        <span className="text-xs text-[var(--sea-ink-soft)] transition-colors duration-200 group-hover:text-white/80">
                          {item.rating}.0
                        </span>
                      </div>
                    </div>
                    <span className="ml-auto text-[10px] text-[var(--sea-ink-soft)] transition-colors duration-200 group-hover:text-white/75">
                      Terverifikasi
                    </span>
                  </div>
                </article>
              ))}
            </div>
            <div
              className="pointer-events-none absolute inset-y-0 right-[calc(var(--page-gutter)*-1)] w-12 bg-gradient-to-l from-white to-transparent md:hidden"
              aria-hidden="true"
            />
          </div>
          <p className={swipeHintClass}>
            <span>
              <span className="font-semibold text-[var(--sea-ink)]">
                {formatCount(items.length)}
              </span>{' '}
              ulasan ditampilkan
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--brand-blue)]">
              Geser untuk lihat lainnya
              <ArrowRight size={14} aria-hidden="true" />
            </span>
          </p>
        </div>
      ) : (
        <p className="mt-[22px] py-9 text-center text-[var(--sea-ink-soft)]">
          {summary.total === 0
            ? 'Belum ada ulasan pelanggan.'
            : 'Belum ada ulasan untuk filter ini.'}
        </p>
      )}
    </section>
  )
}
