// Lokasi file JSON hasil `python data-science/scripts/prep_dashboard.py`.
// Di repo web cukup ganti VITE_DATA_URL (misalnya ke endpoint backend)
// tanpa mengubah komponen.
const BASE = import.meta.env.VITE_DATA_URL ?? '/data/ds'
const FETCH_TIMEOUT_MS = 15_000

export async function fetchJson(name: string): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(`${BASE}/${name}`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new Error(
        `Waktu tunggu memuat ${name} habis (${FETCH_TIMEOUT_MS / 1000} detik). Coba lagi.`,
      )
    }
    throw new Error(`Gagal memuat ${name}: server tidak dapat dihubungi.`)
  }
  if (!res.ok) throw new Error(`Gagal memuat ${name} (HTTP ${res.status})`)
  try {
    return await res.json()
  } catch {
    throw new Error(`Response ${name} tidak valid (bukan JSON).`)
  }
}
