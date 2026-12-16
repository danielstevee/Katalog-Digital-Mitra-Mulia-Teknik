// Membuat URL share WhatsApp untuk magic link review.
// Nomor tujuan tidak diketahui dashboard, jadi memakai format wa.me tanpa
// nomor sehingga WhatsApp membuka pemilih kontak dengan pesan sudah terisi.

import type { ReviewLink } from './types'

export function buildReviewShareUrl(link: ReviewLink): string {
  const greeting = link.customer_name ? `Halo ${link.customer_name},` : 'Halo,'
  const message = [
    greeting,
    'terima kasih telah menggunakan produk kami.',
    `Produk: ${link.product_name}`,
    'Mohon bantu ulas pengalaman Anda melalui tautan berikut:',
    link.magic_url,
    'Terima kasih atas ulasannya.',
  ].join('\n')

  return `https://wa.me/?text=${encodeURIComponent(message)}`
}

export function openReviewShareUrl(link: ReviewLink): void {
  window.open(buildReviewShareUrl(link), '_blank', 'noopener,noreferrer')
}
