// Aksi bersama untuk magic link: salin link dan bagikan lewat WhatsApp.
// Dipakai modal generate serta kartu riwayat link di dashboard admin.

import { Check, Copy, MessageCircle } from 'lucide-react'
import { useState } from 'react'

import type { ReviewLink } from '@/features/review-links/lib/types'
import { openReviewShareUrl } from '@/features/review-links/lib/whatsapp'
import { trackWhatsAppClick } from '@/lib/track'

interface ReviewLinkActionsProps {
  link: ReviewLink
  /** true untuk ukuran tombol kecil di tabel riwayat. */
  compact?: boolean
}

export default function ReviewLinkActions({
  link,
  compact = false,
}: ReviewLinkActionsProps) {
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)

  const sharedClass = compact ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
  const labelClass = compact ? 'ml-1.5' : 'ml-2'

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(link.magic_url)
      setCopied(true)
      setCopyFailed(false)
    } catch {
      setCopied(false)
      setCopyFailed(true)
    }
  }

  function onShare() {
    trackWhatsAppClick('review_share', link.product_id)
    openReviewShareUrl(link)
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-2"
      aria-live="polite"
    >
      <button
        type="button"
        onClick={() => void onCopy()}
        title={copyFailed ? 'Gagal menyalin link' : 'Salin link'}
        className={`inline-flex items-center justify-center font-semibold transition disabled:opacity-60 ${sharedClass} ${
          copied
            ? 'border border-good/40 bg-good/10 text-good'
            : 'border border-line bg-white text-[var(--sea-ink-soft)] hover:bg-[var(--line)]'
        }`}
      >
        {copied ? (
          <Check size={compact ? 13 : 15} aria-hidden="true" />
        ) : (
          <Copy size={compact ? 13 : 15} aria-hidden="true" />
        )}
        <span className={labelClass}>
          {copied
            ? 'Tersalin'
            : copyFailed
              ? 'Gagal'
              : compact
                ? 'Salin'
                : 'Copy Link'}
        </span>
      </button>

      <button
        type="button"
        onClick={onShare}
        title="Bagikan link lewat WhatsApp"
        className={`inline-flex items-center justify-center border border-line bg-white font-semibold text-[var(--sea-ink-soft)] transition hover:bg-[var(--line)] ${sharedClass}`}
      >
        <MessageCircle size={compact ? 13 : 15} aria-hidden="true" />
        <span className={labelClass}>
          {compact ? 'WhatsApp' : 'Share WhatsApp'}
        </span>
      </button>
    </div>
  )
}
