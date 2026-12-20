import { useState } from 'react'

import { Link, createFileRoute } from '@tanstack/react-router'
import { LayoutDashboard, LogOut, Package, Sparkles } from 'lucide-react'

import { useAdminAuth } from '@/features/admin-dashboard/components/AdminPinGate'
import OverviewPage from '@/features/admin-dashboard/pages/OverviewPage'
import ProductManagementPage from '@/features/admin-dashboard/pages/ProductManagementPage'
import RecommendationPage from '@/features/admin-dashboard/pages/RecommendationPage'

export const Route = createFileRoute('/admin/dashboard')({
  component: DashboardPage,
  head: () => ({
    meta: [{ title: 'Dashboard Admin - Katalog Digital MMT' }],
  }),
})

const TABS = [
  {
    key: 'overview',
    label: 'Ringkasan',
    icon: LayoutDashboard,
    Page: OverviewPage,
  },
  {
    key: 'products',
    label: 'Kelola produk',
    icon: Package,
    Page: ProductManagementPage,
  },
  {
    key: 'recommendation',
    label: 'Rekomendasi produk',
    icon: Sparkles,
    Page: RecommendationPage,
  },
]

function DashboardPage() {
  const [tab, setTab] = useState('overview')
  const { logout } = useAdminAuth()
  const active = TABS.find((t) => t.key === tab) ?? TABS[0]
  const Page = active.Page

  return (
    <div className="min-h-dvh bg-[var(--link-bg-hover)] font-sans text-[var(--sea-ink)]">
      <div className="lg:flex">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-[var(--line)] bg-white lg:flex">
          <Link
            to="/"
            aria-label="Kembali ke katalog publik (sesi admin tetap tersimpan)"
            className="flex items-center justify-center border-b border-[var(--line)] px-5 py-6 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)]"
          >
            <img
              src="/logo.svg"
              alt="CV. Mitra Mulia Teknik"
              className="h-14 w-auto max-w-[200px] object-contain"
            />
          </Link>

          <nav
            className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
            aria-label="Menu dashboard"
          >
            <p className="px-3 pb-2 text-xs font-medium text-[var(--sea-ink-soft)]">
              Menu
            </p>
            {TABS.map((t) => {
              const Icon = t.icon
              const isActive = tab === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)] ${
                    isActive
                      ? 'bg-[var(--brand-blue)] font-semibold text-white'
                      : 'font-medium text-[var(--sea-ink)] hover:bg-[var(--line)]'
                  }`}
                >
                  <Icon size={17} aria-hidden="true" />
                  {t.label}
                </button>
              )
            })}
          </nav>

          <div className="space-y-3 border-t border-[var(--line)] px-3 py-4">
            <p className="px-2 text-xs text-[var(--sea-ink-soft)]">
              Capstone Asah 2026 · A26-CS121
            </p>
            <button
              type="button"
              onClick={() => void logout()}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-sm font-medium text-[var(--sea-ink)] transition-colors hover:bg-[var(--line)] hover:text-critical focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)] active:bg-[var(--line)] disabled:opacity-60"
            >
              <LogOut size={17} aria-hidden="true" />
              Keluar
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="sticky top-0 z-30 bg-white shadow-[0_2px_10px_rgba(2,32,71,0.08)] lg:hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-white px-4 py-3">
              <Link
                to="/"
                aria-label="Kembali ke katalog publik (sesi admin tetap tersimpan)"
                className="inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)]"
              >
                <img
                  src="/logo.svg"
                  alt="CV. Mitra Mulia Teknik"
                  className="h-8 w-auto max-w-[120px] object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 border border-[var(--line)] px-3 py-1.5 text-xs font-semibold text-[var(--sea-ink)] transition-colors hover:bg-[var(--line)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)]"
              >
                <LogOut size={14} aria-hidden="true" />
                Keluar
              </button>
            </div>

            <nav
              className="flex gap-1 overflow-x-auto border-b border-[var(--line)] bg-white px-3 py-2"
              aria-label="Menu dashboard"
            >
              {TABS.map((t) => {
                const Icon = t.icon
                const isActive = tab === t.key
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-1.5 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)] ${
                      isActive
                        ? 'border-[var(--brand-blue)] font-semibold text-[var(--brand-blue)]'
                        : 'border-transparent font-medium text-[var(--sea-ink)] hover:bg-[var(--line)]'
                    }`}
                  >
                    <Icon size={15} aria-hidden="true" />
                    {t.label}
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="bg-[var(--brand-blue)] text-white">
            <div className="mx-auto flex max-w-[1400px] flex-wrap items-end justify-between gap-2 px-4 py-4 sm:px-6">
              <div>
                <h1 className="text-xl font-semibold text-white">
                  {active.label}
                </h1>
                <p className="mt-0.5 text-sm text-white/80">
                  CV. Mitra Mulia Teknik, Surabaya
                </p>
              </div>
            </div>
          </div>

          <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
            <Page />
          </main>

          <footer className="mx-auto max-w-[1400px] px-4 pb-8 text-xs text-[var(--sea-ink-soft)] sm:px-6">
            Dashboard Admin · CV. Mitra Mulia Teknik
          </footer>
        </div>
      </div>
    </div>
  )
}