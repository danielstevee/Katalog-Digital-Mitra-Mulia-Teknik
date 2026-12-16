import { useEffect, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { Home, Package, Phone, Star, Wrench } from 'lucide-react'

const navItems = [
  { key: 'beranda', label: 'Beranda', href: '/', icon: Home },
  { key: 'produk', label: 'Produk', href: '/#produk', icon: Package },
  { key: 'layanan', label: 'Layanan', href: '/#layanan', icon: Wrench },
  {
    key: 'testimonial',
    label: 'Testimonial',
    href: '/#testimonial',
    icon: Star,
  },
  { key: 'kontak', label: 'Kontak', href: '/#kontak', icon: Phone },
] as const

const sectionIds = ['produk', 'layanan', 'testimonial', 'kontak'] as const

export default function BottomNav() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const isHome = pathname === '/'
  const [activeKey, setActiveKey] = useState('beranda')

  useEffect(() => {
    if (!isHome) {
      setActiveKey('')
      return
    }

    setActiveKey('beranda')
    let frame = 0

    const update = () => {
      frame = 0
      const offset = 140
      let current = 'beranda'

      for (const id of sectionIds) {
        const element = document.getElementById(id)
        if (element && element.getBoundingClientRect().top <= offset) {
          current = id
        }
      }

      const doc = document.documentElement
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
        current = 'kontak'
      }

      setActiveKey(current)
    }

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [isHome])

  if (pathname.startsWith('/admin')) return null

  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--line)] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(17,24,39,0.1)] backdrop-blur-[10px] min-[820px]:hidden"
    >
      <ul className="m-0 grid list-none grid-cols-5 p-0">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeKey === item.key

          return (
            <li key={item.key}>
              <a
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveKey(item.key)}
                className={`flex h-[58px] flex-col items-center justify-center gap-1 text-[11px] font-medium no-underline transition-colors ${
                  isActive
                    ? 'text-[var(--brand-blue)]'
                    : 'text-[var(--sea-ink-soft)] hover:text-[var(--brand-blue)]'
                }`}
              >
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.2 : 1.8}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
