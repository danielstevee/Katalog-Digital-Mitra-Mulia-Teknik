import { createFileRoute } from '@tanstack/react-router'

import Reveal from '../components/Reveal'

export const Route = createFileRoute('/about')({
  component: About,
})

function About() {
  return (
    <main className="page-wrap px-4 py-12">
      <Reveal>
        <section className="island-shell rounded-2xl p-6 sm:p-8">
          <p className="island-kicker mb-2">Tentang</p>
          <h1 className="display-title mb-3 text-4xl font-bold text-[var(--sea-ink)] sm:text-5xl">
            CV. Mitra Mulia Teknik
          </h1>
          <p className="m-0 max-w-3xl text-base leading-8 text-[var(--sea-ink-soft)]">
            Mitra Mulia Teknik menyediakan produk, layanan, dan solusi teknik
            untuk kebutuhan industri. Katalog digital ini membantu pelanggan
            menemukan produk dan informasi layanan dengan lebih mudah.
          </p>
        </section>
      </Reveal>
    </main>
  )
}
