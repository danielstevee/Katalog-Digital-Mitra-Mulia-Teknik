import { useEffect, useRef, useState } from 'react'
import { homeSlides } from '../data/home'

const SLIDE_DURATION = 5000

const tabClass =
  'h-[30px] w-9 cursor-pointer border-0 text-[13px] font-semibold transition-[background-color,color,transform] duration-200 max-[640px]:h-9 max-[640px]:w-10'

export default function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0)
  const frameRef = useRef<HTMLDivElement>(null)
  const activeSlide = homeSlides[activeIndex]

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % homeSlides.length)
    }, SLIDE_DURATION)

    return () => window.clearTimeout(timer)
  }, [activeIndex])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const update = () => {
      frame = 0
      const element = frameRef.current
      if (!element) return

      const rect = element.getBoundingClientRect()
      const offset = Math.max(-18, Math.min(18, -rect.top / 16))
      element.style.setProperty('--parallax', `${offset}px`)
    }

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section className="rise-in" aria-label="Solusi Mitra Mulia Teknik">
      <div className="overflow-hidden">
        <h1
          key={activeSlide.title}
          className="slide-enter mb-4 mt-0 text-[clamp(2rem,3.6vw,3rem)] font-normal leading-[1.15] tracking-[-0.02em] text-[var(--sea-ink)]"
          aria-live="polite"
        >
          {activeSlide.title}
        </h1>
      </div>

      <div className="flex justify-end" aria-label="Pilih slide">
        {homeSlides.map((slide, index) => (
          <button
            key={slide.title}
            type="button"
            aria-label={`Slide ${index + 1}: ${slide.title}`}
            aria-current={index === activeIndex}
            className={`${tabClass} ${
              index === activeIndex
                ? 'scale-[1.18] bg-[var(--brand-blue)] text-white hover:-translate-y-px hover:scale-[1.18] active:scale-110'
                : 'bg-[#d9d9d9] text-black hover:-translate-y-px hover:bg-[#c4c4c4] active:translate-y-0 active:scale-95'
            }`}
            onClick={() => setActiveIndex(index)}
          >
            {index + 1}
          </button>
        ))}
      </div>

      <div className="carousel-frame" ref={frameRef}>
        <div className="carousel-parallax">
          {homeSlides.map((slide, index) => (
            <img
              key={slide.image}
              className={`carousel-image${index === activeIndex ? ' is-active' : ''}`}
              src={slide.image}
              alt={slide.title}
              aria-hidden={index !== activeIndex}
            />
          ))}
        </div>

        <div className="carousel-progress" aria-hidden="true">
          <span key={activeIndex} className="carousel-progress-fill" />
        </div>
      </div>

      <div className="overflow-hidden">
        <p
          key={activeSlide.description}
          className="slide-enter slide-enter-delay ml-auto mt-[22px] max-w-[540px] text-justify text-base leading-[1.65] text-[var(--sea-ink)] max-[640px]:mt-4"
        >
          {activeSlide.description}
        </p>
      </div>
    </section>
  )
}
