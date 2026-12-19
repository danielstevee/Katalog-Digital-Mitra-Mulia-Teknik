import { Link } from '@tanstack/react-router'
import { Globe2, Instagram, Mail, Phone } from 'lucide-react'

import { contactInfo } from '@/data/home'

const footerGroups = [
  {
    title: 'Produk',
    links: [
      { label: 'Katalog Produk', href: '/#produk' },
      { label: 'Layanan', href: '/#layanan' },
    ],
  },
  {
    title: 'Sumber Daya',
    links: [
      { label: 'Testimoni', href: '/#testimonial' },
      { label: 'Hubungi Kami', href: '/#kontak' },
    ],
  },
]

const socialClass =
  'inline-flex size-11 items-center justify-center rounded-full bg-white text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-20 bg-[var(--brand-blue)] text-white">
      <div className="mmt-container grid grid-cols-1 gap-x-10 gap-y-10 pt-12 pb-2 sm:grid-cols-2 lg:grid-cols-[380px_1fr_1fr] lg:pt-[50px]">
        <div>
          <Link
            to="/"
            aria-label="Mitra Mulia Teknik, beranda"
            className="inline-flex"
          >
            <img
              src="/logo-footer.png"
              alt="Mitra Mulia Teknik"
              className="h-auto w-[298px] max-w-full"
            />
          </Link>
          <p className="mb-0 mt-7 max-w-[310px] text-[15px] leading-7 text-white">
            Kami mendukung kebutuhan bisnis dan industri Anda dengan produk
            serta layanan teknik yang tepat.
          </p>
          <div className="mt-6 flex gap-3.5">
            <a
              href="/#kontak"
              aria-label="Email dan kontak Mitra Mulia Teknik"
              className={socialClass}
            >
              <Mail size={19} aria-hidden="true" />
            </a>
            <a
              href="/#produk"
              aria-label="Lihat katalog produk"
              className={socialClass}
            >
              <Globe2 size={19} aria-hidden="true" />
            </a>
            <a
              href={contactInfo.phoneHref}
              aria-label="Telepon Mitra Mulia Teknik"
              className={socialClass}
            >
              <Phone size={19} aria-hidden="true" />
            </a>
            <a
              href="#"
              aria-label="Media sosial Mitra Mulia Teknik (segera hadir)"
              aria-disabled="true"
              className={socialClass}
              onClick={(event) => event.preventDefault()}
            >
              <Instagram size={19} aria-hidden="true" />
            </a>
          </div>
        </div>

        {footerGroups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="mb-7 mt-0 text-[17px] font-bold leading-6 text-white">
              {group.title}
            </h2>
            <ul className="m-0 flex list-none flex-col gap-[22px] p-0">
              {group.links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-[15px] leading-6 text-white no-underline hover:text-white/80 hover:underline"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="mmt-container pt-12 pb-8 max-[820px]:pb-24">
        <p
          className="m-0 text-center text-[15px] leading-6 text-white"
          suppressHydrationWarning
        >
          &copy; {year} CV. Mitra Mulia Teknik. Hak cipta dilindungi.
        </p>
      </div>
    </footer>
  )
}
