import { Link } from '@tanstack/react-router'
import { AlertTriangle, ArrowLeft, Home, RefreshCw } from 'lucide-react'

export function NotFoundPage() {
  return (
    <main className="mmt-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="m-0 text-[64px] leading-none font-semibold tracking-tight text-[var(--brand-blue)]">
        404
      </p>
      <h1 className="mt-4 text-2xl font-semibold text-[var(--sea-ink)] sm:text-3xl">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-[var(--sea-ink-soft)]">
        Halaman yang Anda cari tidak tersedia atau sudah dipindahkan. Periksa
        kembali alamatnya atau kembali ke beranda.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-[var(--brand-blue)] px-6 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[var(--brand-blue-hover)]"
        >
          <Home size={16} aria-hidden="true" />
          Kembali ke Beranda
        </Link>
        <a
          href="/#produk"
          className="inline-flex items-center gap-2 border border-[var(--line)] bg-white px-6 py-3 text-sm font-semibold text-[var(--sea-ink)] no-underline transition-colors hover:border-[var(--brand-blue)] hover:text-[var(--brand-blue)]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Lihat Katalog
        </a>
      </div>
    </main>
  )
}

export function RouteErrorPage({
  error,
  reset,
}: {
  error: unknown
  reset: () => void
}) {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : ''

  return (
    <main className="mmt-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <span
        className="grid size-14 place-items-center rounded-full bg-[#FEF3F2] text-[#D92D20]"
        aria-hidden="true"
      >
        <AlertTriangle size={26} />
      </span>
      <h1 className="mt-4 text-2xl font-semibold text-[var(--sea-ink)] sm:text-3xl">
        Terjadi kesalahan tak terduga
      </h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-[var(--sea-ink-soft)]">
        Maaf, halaman ini mengalami kendala saat ditampilkan. Coba muat ulang
        halaman atau kembali ke beranda.
      </p>
      {message && (
        <p className="mt-2 max-w-md text-xs break-words text-[#9399A2]">
          {message}
        </p>
      )}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex cursor-pointer items-center gap-2 rounded-sm bg-[var(--brand-blue)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)]"
        >
          <RefreshCw size={16} aria-hidden="true" />
          Coba lagi
        </button>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-sm border border-[var(--line)] bg-white px-6 py-3 text-sm font-semibold text-[var(--sea-ink)] no-underline transition-colors hover:border-[var(--brand-blue)] hover:text-[var(--brand-blue)]"
        >
          <Home size={16} aria-hidden="true" />
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  )
}
