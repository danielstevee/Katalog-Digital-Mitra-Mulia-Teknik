// Modal generate Magic Link Review pada dashboard admin.

import { useEffect, useState } from 'react'
import { CheckCircle2, Link2, X } from 'lucide-react'

import { generateReviewLink } from '@/features/review-links/lib/api'
import { dateTime } from '@/features/review-links/lib/format'
import type { Product } from '@/features/products/lib/types'
import { handleProductImageError, productImageRef } from '@/lib/image'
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
  'w-full border border-line bg-white px-3 py-2.5 text-sm font-normal text-[var(--sea-ink)] focus:border-[var(--brand-blue)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)]'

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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/55 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        aria-labelledby="review-link-modal-title"
        aria-modal="true"
        role="dialog"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto bg-white p-6 sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-blue)]">
              <Link2 size={14} aria-hidden="true" />
              Magic Link Review
            </p>
            <h2
              id="review-link-modal-title"
              className="text-xl font-semibold text-[var(--sea-ink)]"
            >
              {createdLink ? 'Link berhasil dibuat' : 'Generate Magic Link'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className=" p-2 text-[var(--sea-ink-soft)] transition hover:bg-[var(--line)] hover:text-[var(--sea-ink)]"
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 border border-line bg-page p-4">
          <div className="flex items-center gap-3">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt=""
                onError={handleProductImageError}
                ref={productImageRef}
                className="h-12 w-12 shrink-0 border border-line object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--link-bg-hover)] text-base font-bold text-[var(--brand-blue)]">
                {(product.name.charAt(0) || '?').toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--sea-ink)]">
                {product.name}
              </p>
              <p className="text-xs text-[var(--sea-ink-soft)]">
                ID {product.id} · {product.category}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 border border-critical/40 bg-critical/5 px-3 py-2.5 text-sm text-critical"
          >
            {error}
          </p>
        )}

        {createdLink ? (
          <div className="mt-5 space-y-4">
            <div className=" border border-good/40 bg-good/5 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-good">
                <CheckCircle2 size={16} aria-hidden="true" />
                Magic link siap digunakan
              </p>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--sea-ink-soft)]">Referensi pesanan</dt>
                  <dd className="text-right font-medium text-[var(--sea-ink)]">
                    {createdLink.order_ref}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--sea-ink-soft)]">Kategori</dt>
                  <dd className="text-right font-medium text-[var(--sea-ink)]">
                    {FEEDBACK_CATEGORY_LABEL[createdLink.category]}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--sea-ink-soft)]">Customer</dt>
                  <dd className="text-right font-medium text-[var(--sea-ink)]">
                    {createdLink.customer_name}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--sea-ink-soft)]">Berlaku sampai</dt>
                  <dd className="text-right font-medium text-[var(--sea-ink)]">
                    {dateTime(createdLink.expires_at)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className=" border border-line bg-page p-4">
              <p className="text-[13px] font-medium text-[var(--sea-ink-soft)]">Magic URL</p>
              <code className="mt-1.5 block break-all bg-white px-3 py-2 text-[13px] text-[var(--brand-blue)]">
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
                className="btn-sweep bg-[var(--brand-blue)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-blue-hover)]"
              >
                Buat link lain
              </button>
              <button
                type="button"
                onClick={onClose}
                className=" border border-line px-4 py-2.5 text-sm font-semibold text-[var(--sea-ink-soft)] transition hover:bg-[var(--line)]"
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
                className="text-[13px] font-medium text-[var(--sea-ink-soft)]"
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
              <span className="text-xs font-normal text-[var(--sea-ink-soft)]">
                Nomor invoice atau referensi pesanan unik untuk link ini.
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="review-customer-name"
                className="text-[13px] font-medium text-[var(--sea-ink-soft)]"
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
              <span className="text-xs font-normal text-[var(--sea-ink-soft)]">
                Nama customer ditampilkan pada halaman ulasan dan pesan
                WhatsApp.
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="review-category"
                  className="text-[13px] font-medium text-[var(--sea-ink-soft)]"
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
                  className="text-[13px] font-medium text-[var(--sea-ink-soft)]"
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
                className="btn-sweep inline-flex items-center gap-2 bg-[var(--brand-blue)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-blue-hover)] disabled:opacity-60"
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
                className=" border border-line px-4 py-2.5 text-sm font-semibold text-[var(--sea-ink-soft)] transition hover:bg-[var(--line)]"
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
