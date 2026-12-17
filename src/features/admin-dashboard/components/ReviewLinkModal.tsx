// Modal generate Magic Link Review pada dashboard admin.

import { useEffect, useState } from 'react'
import { CheckCircle2, Link2, X } from 'lucide-react'

import { generateReviewLink } from '@/features/review-links/lib/api'
import { dateTime } from '@/features/review-links/lib/format'
import type { Product } from '@/features/products/lib/types'
import { FEEDBACK_CATEGORY_LABEL } from '@/features/review-links/lib/types'
import type {
  FeedbackCategory,
  ReviewLink,
} from '@/features/review-links/lib/types'
import ReviewLinkActions from './ReviewLinkActions'

interface ReviewLinkModalProps {
  product: Product
  onClose: () => void
}

const INPUT =
  'w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-normal text-ink shadow-[0_1px_2px_rgba(12,45,87,0.04)] focus:border-brand focus:outline-none'

const CATEGORY_OPTIONS: { value: FeedbackCategory; label: string }[] = [
  { value: 'purchase', label: FEEDBACK_CATEGORY_LABEL.purchase },
  { value: 'rental', label: FEEDBACK_CATEGORY_LABEL.rental },
  { value: 'service', label: FEEDBACK_CATEGORY_LABEL.service },
]

const EXPIRY_OPTIONS = [
  { value: '1', label: '1 hari' },
  { value: '7', label: '7 hari (default)' },
  { value: '14', label: '14 hari' },
  { value: '30', label: '30 hari' },
]

function inferCategory(productCategory: string): FeedbackCategory {
  const lower = productCategory.toLowerCase()
  if (lower.includes('sewa') || lower.includes('rental')) return 'rental'
  if (
    lower.includes('servis') ||
    lower.includes('service') ||
    lower.includes('jasa')
  ) {
    return 'service'
  }
  return 'purchase'
}

export default function ReviewLinkModal({
  product,
  onClose,
}: ReviewLinkModalProps) {
  const defaultCategory = inferCategory(product.category)
  const [orderRef, setOrderRef] = useState('')
  const [category, setCategory] = useState<FeedbackCategory>(defaultCategory)
  const [customerName, setCustomerName] = useState('')
  const [expiresInDays, setExpiresInDays] = useState('7')
  const [createdLink, setCreatedLink] = useState<ReviewLink | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function resetForm() {
    setCreatedLink(null)
    setOrderRef('')
    setCategory(defaultCategory)
    setCustomerName('')
    setExpiresInDays('7')
    setBusy(false)
    setError(null)
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return

    const ref = orderRef.trim()
    if (!ref) {
      setError('Referensi pesanan wajib diisi.')
      return
    }
    if (ref.length > 80) {
      setError('Referensi pesanan maksimal 80 karakter.')
      return
    }

    const name = customerName.trim()
    if (!name) {
      setError('Nama customer wajib diisi.')
      return
    }
    if (name.length > 80) {
      setError('Nama customer maksimal 80 karakter.')
      return
    }

    setBusy(true)
    setError(null)
    try {
      const link = await generateReviewLink({
        product_id: product.id,
        order_ref: ref,
        category,
        customer_name: name,
        expires_in_days: Number(expiresInDays),
      })
      setCreatedLink(link)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Link gagal dibuat. Coba lagi sebentar lagi.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#101828]/55 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        aria-labelledby="review-link-modal-title"
        aria-modal="true"
        role="dialog"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-[0.16em] text-brand uppercase">
              <Link2 size={14} aria-hidden="true" />
              Magic Link Review
            </p>
            <h2
              id="review-link-modal-title"
              className="text-xl font-semibold text-ink"
            >
              {createdLink ? 'Link berhasil dibuat' : 'Generate Magic Link'}
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              {createdLink
                ? 'Salin atau bagikan link ulasan kepada customer.'
                : 'Buat link ulasan sekali pakai untuk produk ini.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-full p-2 text-ink-2 transition hover:bg-page hover:text-ink"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-line bg-page p-4">
          <p className="text-xs text-ink-2">Produk yang dipilih</p>
          <div className="mt-2 flex items-center gap-3">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt=""
                className="h-12 w-12 shrink-0 rounded-lg border border-line object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-base font-bold text-brand">
                {(product.name.charAt(0) || '?').toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">
                {product.name}
              </p>
              <p className="text-xs text-ink-2">
                ID {product.id} · {product.category}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-critical/40 bg-critical/5 px-3 py-2.5 text-sm text-critical"
          >
            {error}
          </p>
        )}

        {createdLink ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-good/40 bg-good/5 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-good">
                <CheckCircle2 size={16} aria-hidden="true" />
                Magic link siap digunakan
              </p>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-2">Referensi pesanan</dt>
                  <dd className="text-right font-medium text-ink">
                    {createdLink.order_ref}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-2">Kategori</dt>
                  <dd className="text-right font-medium text-ink">
                    {FEEDBACK_CATEGORY_LABEL[createdLink.category]}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-2">Customer</dt>
                  <dd className="text-right font-medium text-ink">
                    {createdLink.customer_name}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-2">Berlaku sampai</dt>
                  <dd className="text-right font-medium text-ink">
                    {dateTime(createdLink.expires_at)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-line bg-page p-4">
              <p className="text-[13px] font-medium text-ink-2">Magic URL</p>
              <code className="mt-1.5 block break-all rounded-lg bg-white px-3 py-2 text-[13px] text-brand shadow-[0_1px_2px_rgba(12,45,87,0.04)]">
                {createdLink.magic_url}
              </code>
              <div className="mt-3">
                <ReviewLinkActions link={createdLink} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-2"
              >
                Buat link lain
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink-2 transition hover:bg-page"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="review-order-ref"
                className="text-[13px] font-medium text-ink-2"
              >
                Referensi pesanan <span className="text-critical">*</span>
              </label>
              <input
                id="review-order-ref"
                className={INPUT}
                value={orderRef}
                onChange={(event) => setOrderRef(event.target.value)}
                placeholder="mis. INV-2026-001"
                maxLength={80}
                required
                autoFocus
              />
              <span className="text-xs font-normal text-ink-2">
                Nomor invoice atau referensi pesanan unik untuk link ini.
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="review-customer-name"
                className="text-[13px] font-medium text-ink-2"
              >
                Nama customer <span className="text-critical">*</span>
              </label>
              <input
                id="review-customer-name"
                className={INPUT}
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="mis. Ibu Sari"
                maxLength={80}
                required
              />
              <span className="text-xs font-normal text-ink-2">
                Nama customer ditampilkan pada halaman ulasan dan pesan WhatsApp.
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="review-category"
                  className="text-[13px] font-medium text-ink-2"
                >
                  Jenis transaksi <span className="text-critical">*</span>
                </label>
                <select
                  id="review-category"
                  className={INPUT}
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value as FeedbackCategory)
                  }
                >
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="review-expiry"
                  className="text-[13px] font-medium text-ink-2"
                >
                  Masa berlaku link
                </label>
                <select
                  id="review-expiry"
                  className={INPUT}
                  value={expiresInDays}
                  onChange={(event) => setExpiresInDays(event.target.value)}
                >
                  {EXPIRY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-2 disabled:opacity-60"
              >
                {busy && (
                  <span
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
                    aria-hidden="true"
                  />
                )}
                {busy ? 'Membuat link…' : 'Generate Magic Link'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink-2 transition hover:bg-page"
              >
                Batal
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
