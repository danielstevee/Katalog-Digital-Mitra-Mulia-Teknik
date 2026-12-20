import { createFileRoute } from '@tanstack/react-router'

import BrandShowcase from '@/components/BrandShowcase'
import Contact from '@/components/Contact'
import HeroCarousel from '@/components/HeroCarousel'
import ProductShowcase from '@/components/ProductShowcase'
import Reveal from '@/components/Reveal'
import SearchKeywords from '@/components/SearchKeywords'
import ServiceShowcase from '@/components/ServiceShowcase'
import Testimonial from '@/components/Testimonial'
import WhyChooseUs from '@/components/WhyChooseUs'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <main className="mmt-container pt-12">
      <HeroCarousel />

      <Reveal stagger>
        <WhyChooseUs />
      </Reveal>

      <Reveal delay={120}>
        <SearchKeywords />
      </Reveal>

      <Reveal stagger>
        <ProductShowcase />
      </Reveal>

      <Reveal stagger>
        <ServiceShowcase />
      </Reveal>

      <Reveal delay={240}>
        <BrandShowcase />
      </Reveal>

      <Reveal stagger>
        <Testimonial />
      </Reveal>

      <Reveal delay={320}>
        <Contact />
      </Reveal>
    </main>
  )
}
