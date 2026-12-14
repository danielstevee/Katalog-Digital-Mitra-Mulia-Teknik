import { createFileRoute } from '@tanstack/react-router'

import HeroCarousel from '../components/HeroCarousel'
import Reveal from '../components/Reveal'
import SearchKeywords from '../components/SearchKeywords'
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
        <section id="produk" className="home-section">
          <h2>Produk</h2>
          <p>
            Katalog produk dan sparepart industri akan tersedia di halaman ini.
          </p>
        </section>
      </Reveal>

      <Reveal delay={200}>
        <section id="layanan" className="home-section">
          <h2>Layanan</h2>
          <p>
            Informasi layanan instalasi, perawatan, dan perbaikan peralatan
            industri akan segera ditambahkan.
          </p>
        </section>
      </Reveal>

      <Reveal delay={240}>
        <section id="testimonial" className="home-section">
          <h2>Testimonial</h2>
          <p>
            Pengalaman pelanggan akan ditampilkan di sini setelah sistem
            feedback tersedia.
          </p>
        </section>
      </Reveal>

      <Reveal delay={280}>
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
