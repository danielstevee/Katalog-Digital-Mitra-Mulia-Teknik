import { createFileRoute } from '@tanstack/react-router'

import BrandShowcase from '../components/BrandShowcase'
import HeroCarousel from '../components/HeroCarousel'
import ProductShowcase from '../components/ProductShowcase'
import Reveal from '../components/Reveal'
import SearchKeywords from '../components/SearchKeywords'
import ServiceShowcase from '../components/ServiceShowcase'
import Testimonial from '../components/Testimonial'
import WhyChooseUs from '../components/WhyChooseUs'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <main className="mmt-container home-main">
      <HeroCarousel />

      <Reveal delay={80}>
        <WhyChooseUs />
      </Reveal>

      <Reveal delay={120}>
        <SearchKeywords />
      </Reveal>

      <Reveal delay={160}>
        <ProductShowcase />
      </Reveal>

      <Reveal delay={200}>
        <ServiceShowcase />
      </Reveal>

      <Reveal delay={240}>
        <BrandShowcase />
      </Reveal>

      <Reveal delay={280}>
        <Testimonial />
      </Reveal>

      <Reveal delay={320}>
        <section id="kontak" className="home-section">
          <h2>Kontak</h2>
          <p>
            Untuk pertanyaan produk dan layanan, silakan hubungi tim CV. Mitra
            Mulia Teknik melalui tombol Contact di bagian atas halaman.
          </p>
        </section>
      </Reveal>
    </main>
  )
}
