// Lokasi file JSON hasil `python data-science/scripts/prep_dashboard.py`.
// Di repo web cukup ganti VITE_DATA_URL (misalnya ke endpoint backend)
// tanpa mengubah komponen.
const BASE = import.meta.env.VITE_DATA_URL ?? '/data/ds'

export async function fetchJson(name: string): Promise<unknown> {
  const res = await fetch(`${BASE}/${name}`)
  if (!res.ok) throw new Error(`Gagal memuat ${name} (HTTP ${res.status})`)
  return res.json()
}
