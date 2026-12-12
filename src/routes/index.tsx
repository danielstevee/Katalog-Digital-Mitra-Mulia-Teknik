import { Link, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: App })

const features = [
  ['Produk Industri', 'Kompresor, sparepart, dan kebutuhan teknik lainnya.'],
  ['Layanan Teknis', 'Instalasi, perawatan, dan perbaikan mesin industri.'],
  [
    'Sponsor & Merek',
    'Merek sparepart dan sponsor yang bekerja sama dengan kami.',
  ],
  ['Konsultasi', 'Diskusikan kebutuhan Anda langsung dengan tim kami.'],
]

function App() {
  return (
    <main className="page-wrap px-4 pb-8 pt-14">
      <section className="island-shell rise-in relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(79,184,178,0.32),transparent_66%)]" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(47,106,74,0.18),transparent_66%)]" />
        <p className="island-kicker mb-3">CV. Mitra Mulia Teknik</p>
        <h1 className="display-title mb-5 max-w-3xl text-4xl leading-[1.02] font-bold tracking-tight text-[var(--sea-ink)] sm:text-6xl">
          Katalog digital produk dan layanan teknik.
        </h1>
        <p className="mb-8 max-w-2xl text-base text-[var(--sea-ink-soft)] sm:text-lg">
          Temukan produk, layanan, dan portofolio kami dalam satu tempat.
          Jelajahi katalog produk lengkap kami.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/products"
            className="rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-5 py-2.5 text-sm font-semibold text-[var(--lagoon-deep)] no-underline transition hover:-translate-y-0.5 hover:bg-[rgba(79,184,178,0.24)]"
          >
            Lihat Produk
          </Link>
          <a
            href="#kontak"
            className="rounded-full border border-[rgba(23,58,64,0.2)] bg-white/50 px-5 py-2.5 text-sm font-semibold text-[var(--sea-ink)] no-underline transition hover:-translate-y-0.5 hover:border-[rgba(23,58,64,0.35)]"
          >
            Hubungi Kami
          </a>
        </div>
      </section>

      <section id="produk" className="mt-10 scroll-mt-24">
        <p className="island-kicker mb-2">Katalog</p>
        <h2 className="mb-5 text-2xl font-bold text-[var(--sea-ink)]">
          Produk
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(([title, desc], index) => (
            <article
              key={title}
              className="island-shell feature-card rise-in rounded-2xl p-5"
              style={{ animationDelay: `${index * 90 + 80}ms` }}
            >
              <h3 className="mb-2 text-base font-semibold text-[var(--sea-ink)]">
                {title}
              </h3>
              <p className="m-0 text-sm text-[var(--sea-ink-soft)]">{desc}</p>
            </article>
          ))}
        </div>
        <Link
          to="/products"
          className="mt-4 inline-block rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-5 py-2 text-sm font-semibold text-[var(--lagoon-deep)] no-underline transition hover:-translate-y-0.5 hover:bg-[rgba(79,184,178,0.24)]"
        >
          Lihat semua produk →
        </Link>
      </section>

      <section id="layanan" className="mt-10 scroll-mt-24">
        <div className="island-shell rounded-2xl p-6">
          <p className="island-kicker mb-2">Layanan</p>
          <h2 className="mb-3 text-2xl font-bold text-[var(--sea-ink)]">
            Layanan Teknis
          </h2>
          <p className="m-0 max-w-3xl text-sm leading-7 text-[var(--sea-ink-soft)]">
            Kami menyediakan layanan instalasi, perawatan, dan perbaikan untuk
            kebutuhan industri. Detail layanan akan segera tersedia di halaman
            ini.
          </p>
        </div>
      </section>

      <section id="kontak" className="mt-10 scroll-mt-24">
        <div className="island-shell rounded-2xl p-6">
          <p className="island-kicker mb-2">Kontak</p>
          <h2 className="mb-3 text-2xl font-bold text-[var(--sea-ink)]">
            Hubungi Kami
          </h2>
          <p className="m-0 max-w-3xl text-sm leading-7 text-[var(--sea-ink-soft)]">
            Untuk pertanyaan produk dan layanan, hubungi tim CV. Mitra Mulia
            Teknik melalui WhatsApp atau kontak yang akan dicantumkan di sini.
          </p>
        </div>
      </section>
    </main>
  )
}
