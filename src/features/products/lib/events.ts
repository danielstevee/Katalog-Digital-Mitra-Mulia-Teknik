/**
 * Pencatatan minat pengunjung untuk rekomendasi "Sering dicari bersama".
 * Tidak menyimpan data pribadi: hanya ID sesi acak (berlaku selama tab browser terbuka),
 * ID produk, dan jenis aksi. Kegagalan pencatatan tidak pernah mengganggu halaman.
 */
export type ProductEventType = 'click' | 'rent' | 'buy'

const SESSION_KEY = 'mmt_session_id'
const sent = new Set<string>()

function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID().replaceAll('-', '')
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`
}

export function getSessionId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    let id = window.sessionStorage.getItem(SESSION_KEY)
    if (!id) {
      id = randomId()
      window.sessionStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return null
  }
}

export function trackProductEvent(
  productId: number,
  eventType: ProductEventType,
): void {
  const sessionId = getSessionId()
  if (!sessionId) return

  // satu jenis aksi per produk per sesi sudah cukup untuk rekomendasi
  const key = `${sessionId}:${productId}:${eventType}`
  if (sent.has(key)) return
  sent.add(key)

  void fetch(`/api/v1/products/${productId}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event_type: eventType, session_id: sessionId }),
    keepalive: true,
  }).catch(() => {
    sent.delete(key)
  })
}
