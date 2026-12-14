import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Search } from 'lucide-react'

export default function Header() {
  return (
    <header className="site-header">
      <nav className="mmt-container header-nav" aria-label="Navigasi utama">
        <Link to="/" className="brand" aria-label="Mitra Mulia Teknik, beranda">
          <img src="/logo.svg" alt="" className="brand-logo" />
        </Link>

        <div className="header-links">
          <Link
            to="/"
            className="header-link"
            activeProps={{ className: 'header-link is-active' }}
          >
            Beranda
          </Link>
          <a href="/#produk" className="header-link">
            Produk
          </a>
          <a href="/#layanan" className="header-link">
            Layanan
          </a>
          <a href="/#testimonial" className="header-link">
            Testimonial
          </a>
          <a href="/#kontak" className="header-link">
            Kontak
          </a>
        </div>

        <div className="header-tools">
          <label className="header-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari produk, layanan, atau kebutuhan industri..."
              aria-label="Cari"
            />
          </label>
          <a href="/#kontak" className="contact-button">
            Contact
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </nav>
    </header>
  )
}
