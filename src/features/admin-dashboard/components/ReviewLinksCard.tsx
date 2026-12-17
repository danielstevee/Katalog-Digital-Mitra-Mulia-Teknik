// Kartu riwayat Magic Link Review di dashboard admin:
// ringkasan status, filter, dan daftar link + aksi copy/share.

import { useState } from 'react'

import { useReviewLinks } from '@/features/review-links/lib/useReviewLinks'
import {
  FEEDBACK_CATEGORY_LABEL,
  REVIEW_LINK_STATUS_LABEL,
} from '@/features/review-links/lib/types'
import type { ReviewLink, ReviewLinkStatus } from '@/features/review-links/lib/types'
import { dateTime, shortToken } from '@/features/review-links/lib/format'
import { Card, Loading, ErrorBox } from './ui'
import ReviewLinkActions from './ReviewLinkActions'

type StatusFilter = 'all' | ReviewLinkStatus

const STATUS_BADGE: Record<ReviewLinkStatus, string> = {
  active: 'bg-good/10 text-good',
  used: 'bg-brand-soft text-brand',
  expired: 'bg-line text-ink-2',
}

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'active', label: 'Active' },
  { value: 'used', label: 'Used' },
  { value: 'expired', label: 'Expired' },
]

function statusOf(link: ReviewLink): ReviewLinkStatus {
  return link.status
}

export default function ReviewLinksCard() {
  const { links, ready, error } = useReviewLinks()
  const [filter, setFilter] = useState<StatusFilter>('all')

  const counts = {
    all: links.length,
    active: links.filter((link) => statusOf(link) === 'active').length,
    used: links.filter((link) => statusOf(link) === 'used').length,
    expired: links.filter((link) => statusOf(link) === 'expired').length,
  } satisfies Record<StatusFilter, number>

  const rows =
    filter === 'all' ? links : links.filter((link) => statusOf(link) === filter)

  return (
    <Card
      title="Magic Link Review"
      subtitle="Riwayat link ulasan produk tersimpan di database"
      action={
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter status link"
        >
          {FILTERS.map((option) => {
            const active = filter === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                aria-pressed={active}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-brand bg-brand-soft text-navy'
                    : 'border-line bg-white text-ink-2 hover:bg-page'
                }`}
              >
                {option.label}
                <span className="ml-1.5 tabular-nums text-ink-2">
                  {counts[option.value]}
                </span>
              </button>
            )
          })}
        </div>
      }
    >
      {!ready && !error && <Loading text="Memuat link ulasan..." />}

      {error && (
        <ErrorBox error={error} hint="Muat ulang halaman untuk mencoba lagi." />
      )}

      {ready && !error && rows.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line bg-page px-4 py-8 text-center">
          <p className="text-sm font-semibold text-ink">
            {links.length === 0
              ? 'Belum ada magic link review.'
              : `Tidak ada link berstatus ${filter} saat ini.`}
          </p>
          <p className="mt-1 text-[13px] text-ink-2">
            Klik tombol <b>Magic Link</b> pada daftar produk untuk membuat link.
          </p>
        </div>
      )}

      {ready && !error && rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-ink-2">
                <th className="py-2 pr-3 font-semibold">Produk & token</th>
                <th className="py-2 pr-3 font-semibold">Customer</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold">Berlaku sampai</th>
                <th className="py-2 pr-3 font-semibold">Dibuat</th>
                <th className="py-2 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((link) => (
                <tr
                  key={link.id}
                  className="border-b border-line/70 align-middle"
                >
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-ink">
                      {link.product_name}
                    </p>
                    <p className="text-xs text-ink-2">
                      {link.order_ref} · {FEEDBACK_CATEGORY_LABEL[link.category]}{' '}
                      ·{' '}
                      <code className="text-[11px]">
                        {shortToken(link.token)}
                      </code>
                    </p>
                  </td>
                  <td className="py-2.5 pr-3 text-ink-2">
                    {link.customer_name}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[link.status]}`}
                    >
                      {REVIEW_LINK_STATUS_LABEL[link.status]}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-ink-2">
                    {dateTime(link.expires_at)}
                  </td>
                  <td className="py-2.5 pr-3 text-ink-2">
                    {dateTime(link.created_at)}
                  </td>
                  <td className="py-2.5">
                    {link.status === 'active' ? (
                      <ReviewLinkActions link={link} compact />
                    ) : (
                      <span
                        className="text-xs text-ink-2"
                        title={`Link berstatus ${link.status} tidak dapat digunakan lagi.`}
                      >
                        —
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 text-xs text-ink-2">
        Status Active/Used/Expired dihitung dari masa berlaku dan status
        penggunaan token di database. Halaman{' '}
        <code className="rounded bg-page px-1 py-0.5">/review/[token]</code>{' '}
        belum tersedia.
      </p>
    </Card>
  )
}
