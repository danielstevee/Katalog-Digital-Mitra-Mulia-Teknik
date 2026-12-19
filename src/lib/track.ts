// Pencatat klik tombol WhatsApp ke backend untuk statistik dashboard admin.
// Gagal mengirim tidak boleh mengganggu UX, jadi semua error diabaikan.

export type WhatsAppClickSource =
  | 'contact'
  | 'product_inquiry'
  | 'review_share'
  | 'service_cta'

export function trackWhatsAppClick(
  source: WhatsAppClickSource,
  productId?: number,
): void {
  void fetch('/api/v1/whatsapp-clicks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source,
      product_id: productId ?? null,
    }),
    keepalive: true,
  }).catch(() => {})
}
