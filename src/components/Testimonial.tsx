import { useState } from 'react'
import { Star } from 'lucide-react'

import { testimonialSummary, testimonials } from '../data/home'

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

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span
      className={`inline-flex gap-[3px] text-warning${className ? ` ${className}` : ''}`}
      aria-label={`Rating ${rating} dari 5`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={18}
          strokeWidth={1.5}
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

      {filteredTestimonials.length > 0 ? (
        <div className="mt-[22px] flex max-h-[620px] flex-col gap-[18px] overflow-y-auto overscroll-contain pr-3.5 scroll-thin max-[640px]:max-h-none max-[640px]:overflow-visible max-[640px]:pr-0">
          {filteredTestimonials.map((item, index) => (
            <article
              key={`${item.name}-${index}`}
              className="bg-[var(--brand-blue)] px-[26px] py-[22px] text-white max-[640px]:px-5 max-[640px]:py-[18px]"
            >
              <div className="flex items-center justify-between gap-4">
                <h3 className="m-0 text-base font-semibold">{item.name}</h3>
                <Stars rating={item.rating} />
              </div>
              <p className="mt-3 text-justify text-sm leading-[1.75]">
                {item.message}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-[22px] py-9 text-center text-[var(--sea-ink-soft)]">
          Belum ada ulasan untuk filter ini.
        </p>
      )}
    </section>
  )
}
