import { useEffect, useRef, useState } from 'react'
import { homeSlides } from '../data/home'

const SLIDE_DURATION = 5000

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
    <section
      className="hero-carousel rise-in"
      aria-label="Solusi Mitra Mulia Teknik"
    >
      <div className="hero-text-mask">
        <h1
          key={activeSlide.title}
          className="hero-title slide-enter"
          aria-live="polite"
        >
          {activeSlide.title}
        </h1>
      </div>

      <div className="carousel-tabs" aria-label="Pilih slide">
        {homeSlides.map((slide, index) => (
          <button
            key={slide.title}
            type="button"
            aria-label={`Slide ${index + 1}: ${slide.title}`}
            aria-current={index === activeIndex}
            className={
              index === activeIndex ? 'carousel-tab is-active' : 'carousel-tab'
            }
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

      <div className="hero-text-mask">
        <p
          key={activeSlide.description}
          className="hero-description slide-enter slide-enter-delay"
        >
          {activeSlide.description}
        </p>
      </div>
    </section>
  )
}
