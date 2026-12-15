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
      className={`testimonial-stars${className ? ` ${className}` : ''}`}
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
      className="testimonials"
      aria-labelledby="testimonial-title"
    >
      <h2 id="testimonial-title" className="testimonials-heading">
        Pendapat Anda Berarti Bagi Kami
      </h2>
      <p className="testimonials-subheading">
        Bagikan pengalaman Anda bersama Mitra Mulia Teknik untuk membantu kami
        meningkatkan kualitas pelayanan.
      </p>

      <div className="testimonial-summary">
        <div className="testimonial-average">
          <Star
            className="testimonial-average-star"
            size={72}
            strokeWidth={1}
            fill="currentColor"
            aria-hidden="true"
          />
          <span className="testimonial-average-value">
            {testimonialSummary.average}/5
          </span>
          <span className="testimonial-average-label">
            Rating rata-rata pelanggan
          </span>
        </div>

        <div className="testimonial-distribution">
          {ratingLevels.map((level) => {
            const count = testimonialSummary.distribution[level]
            const percent = (count / testimonialSummary.total) * 100

            return (
              <div key={level} className="testimonial-bar-row">
                <span className="testimonial-bar-label">
                  {level}
                  <Star
                    size={14}
                    strokeWidth={1.5}
                    fill="currentColor"
                    aria-hidden="true"
                  />
                </span>
                <span className="testimonial-bar-track">
                  <span
                    className="testimonial-bar-fill"
                    style={{ width: `${percent}%` }}
                  />
                </span>
                <span className="testimonial-bar-count">
                  {formatCount(count)}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div
        className="testimonial-filters"
        role="group"
        aria-label="Filter ulasan"
      >
        {ratingFilters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            className={`testimonial-filter${activeFilter === filter.value ? ' is-active' : ''}`}
            aria-pressed={activeFilter === filter.value}
            onClick={() => setActiveFilter(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {filteredTestimonials.length > 0 ? (
        <div className="testimonial-list">
          {filteredTestimonials.map((item, index) => (
            <article key={`${item.name}-${index}`} className="testimonial-card">
              <div className="testimonial-card-head">
                <h3 className="testimonial-card-name">{item.name}</h3>
                <Stars rating={item.rating} />
              </div>
              <p className="testimonial-card-message">{item.message}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="testimonial-empty">Belum ada ulasan untuk filter ini.</p>
      )}
    </section>
  )
}
