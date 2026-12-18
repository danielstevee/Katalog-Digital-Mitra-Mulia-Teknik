import { useState } from 'react'
import { ArrowRight, Star } from 'lucide-react'

import { testimonialSummary, testimonials } from '@/data/home'

const scrollAreaClass =
  'mt-[22px] flex gap-5 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-thin mx-[calc(var(--page-gutter)*-1)] px-[var(--page-gutter)] pb-2 md:mx-0 md:grid md:grid-cols-2 md:max-h-[620px] md:overflow-y-auto md:overscroll-contain md:px-0 md:pb-0 md:pr-3.5 md:snap-none'

const swipeItemClass =
  'max-md:w-[85vw] max-md:max-w-[340px] max-md:shrink-0 max-md:snap-start'

const swipeHintClass =
  'mb-0 mt-3 flex items-center justify-between gap-3 text-[13px] text-[var(--sea-ink-soft)] md:hidden'

type RatingFilter = 'all' | 1 | 2 | 3 | 4 | 5

const formatCount = (value: number) => value.toLocaleString('en-US')

const ratingFilters: { value: RatingFilter; label: string }[] = [
  { value: 'all', label: `Semua (${formatCount(testimonialSummary.total)})` },
  { value: 5, label: 'Bintang 5' },
  { value: 4, label: 'Bintang 4' },
  { value: 3, label: 'Bintang 3' },
  { value: 2, label: 'Bintang 2' },
  { value: 1, label: 'Bintang 1' },
]

const ratingLevels = [5, 4, 3, 2, 1] as const

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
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

export default function Testimonial() {
  const [activeFilter, setActiveFilter] = useState<RatingFilter>('all')

  const filteredTestimonials =
    activeFilter === 'all'
      ? testimonials
      : testimonials.filter((item) => item.rating === activeFilter)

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
        Bagikan pengalaman Anda bersama Mitra Mulia Teknik untuk membantu kami
        meningkatkan kualitas pelayanan.
      </p>

      {/* Ringkasan Rating */}
      <div className="mt-11 grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.9fr)] items-center gap-14 max-[900px]:mt-9 max-[900px]:grid-cols-1 max-[900px]:gap-7">
        <div className="flex flex-col items-center text-center">
          <Star
            className="text-warning"
            size={72}
            strokeWidth={1}
            fill="currentColor"
            aria-hidden="true"
          />
          <span className="mt-2 text-[44px] font-normal leading-[1.1] tracking-[-0.02em] text-[var(--sea-ink)]">
            {testimonialSummary.average}/5
          </span>
          <span className="mt-1.5 text-[15px] text-[var(--sea-ink)]">
            Rating rata-rata pelanggan
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {ratingLevels.map((level) => {
            const count = testimonialSummary.distribution[level]
            const percent = (count / testimonialSummary.total) * 100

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

      {/* Filter */}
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
            className={`cursor-pointer border px-4 py-[9px] text-sm transition-colors ${
              activeFilter === filter.value
                ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white'
                : 'border-[rgba(17,24,39,0.3)] bg-white text-[var(--sea-ink)] hover:border-[var(--brand-blue)] hover:text-[var(--brand-blue)]'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Grid Ulasan 2 Kolom (Tinggi dibatasi + Scroll manual); swipe horizontal di mobile/tablet */}
      {filteredTestimonials.length > 0 ? (
        <div>
          <div className="relative">
            <div className={scrollAreaClass}>
              {filteredTestimonials.map((item, index) => (
                <article
                  key={`${item.name}-${index}`}
                  className={`group flex flex-col justify-between border border-[var(--line)] bg-white p-6 text-[var(--sea-ink)] transition-colors duration-200 hover:border-[var(--brand-blue)] hover:bg-[var(--brand-blue)] hover:text-white ${swipeItemClass}`}
                >
                  <p className="m-0 text-left text-[15px] leading-[1.75] text-[var(--sea-ink-soft)] transition-colors duration-200 group-hover:text-white/95">
                    “{item.message}”
                  </p>

                  <div className="mt-6 flex items-center gap-3 border-t border-[var(--line)] pt-4 transition-colors duration-200 group-hover:border-white/20">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#eef2f7] text-xs font-semibold text-[var(--brand-blue)] transition-colors duration-200 group-hover:bg-white/15 group-hover:text-white">
                      {getInitials(item.name)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="m-0 truncate text-[15px] font-semibold">
                        {item.name}
                      </h3>
                      <div className="mt-0.5 flex items-center gap-2">
                        <Stars rating={item.rating} size={14} />
                        <span className="text-xs text-[var(--sea-ink-soft)] transition-colors duration-200 group-hover:text-white/80">
                          {item.rating}.0
                        </span>
                      </div>
                    </div>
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
                {filteredTestimonials.length}
              </span>{' '}
              ulasan
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--brand-blue)]">
              Geser untuk lihat lainnya
              <ArrowRight size={14} aria-hidden="true" />
            </span>
          </p>
        </div>
      ) : (
        <p className="mt-[22px] py-9 text-center text-[var(--sea-ink-soft)]">
          Belum ada ulasan untuk filter ini.
        </p>
      )}
    </section>
  )
}
