import { Link, useRouterState } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'

import ProductSearch from './ProductSearch'

const headerLink =
  'whitespace-nowrap text-sm font-medium text-[var(--sea-ink)] no-underline hover:text-[var(--brand-blue)]'

export default function Header() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const isFeedback =
    pathname === '/feedback' || pathname.startsWith('/review/')

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--header-bg)] backdrop-blur-[10px]">
      <nav
        className="mmt-container flex min-h-[76px] items-center gap-6 max-[640px]:gap-3"
        aria-label="Navigasi utama"
      >
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-2.5 text-[var(--sea-ink)] no-underline"
          aria-label="Mitra Mulia Teknik, beranda"
        >
          <img
            src="/logo.svg"
            alt=""
            className="h-auto w-[260px] object-contain max-[820px]:w-[200px] max-[640px]:w-[160px]"
          />
        </Link>

        {!isFeedback && (
          <div className="ml-auto flex items-center gap-[22px] max-[1000px]:gap-3 max-[820px]:hidden">
            <Link
              to="/"
              className={headerLink}
              activeProps={{ className: 'text-[var(--brand-blue)]' }}
            >
              Beranda
            </Link>
            <a href="/#produk" className={headerLink}>
              Produk
            </a>
            <a href="/#layanan" className={headerLink}>
              Layanan
            </a>
            <a href="/#testimonial" className={headerLink}>
              Testimonial
            </a>
            <a href="/#kontak" className={headerLink}>
              Kontak
            </a>
          </div>
        )}

        <div
          className={`flex items-center gap-2.5 ${
            isFeedback ? 'ml-auto' : 'max-[820px]:ml-auto'
          }`}
        >
          {!isFeedback && <ProductSearch />}
          <a
            href="/#kontak"
            className="relative inline-flex h-[38px] shrink-0 items-center gap-[7px] overflow-hidden whitespace-nowrap bg-[var(--brand-blue)] px-[18px] text-sm font-semibold text-white no-underline transition-colors after:pointer-events-none after:absolute after:inset-0 after:translate-x-[-120%] after:bg-[linear-gradient(105deg,transparent_32%,rgba(255,255,255,0.28)_50%,transparent_68%)] after:transition-transform after:duration-[600ms] after:content-[''] hover:-translate-y-px hover:bg-[var(--brand-blue-hover)] hover:text-white hover:after:translate-x-[120%] [&_svg]:transition-transform [&_svg]:duration-200 [&_svg]:ease-[var(--ease-expo)] hover:[&_svg]:translate-x-0.5 hover:[&_svg]:-translate-y-0.5"
          >
            Contact
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </nav>
    </header>
  )
}
