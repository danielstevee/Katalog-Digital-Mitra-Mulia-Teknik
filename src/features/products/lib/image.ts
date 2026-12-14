// Helper unggah foto produk (demo front-end).
// File dipadatkan di browser menjadi data URL JPEG agar muat di localStorage.
// Saat backend siap, file ini diganti dengan unggah ke Supabase Storage
// lewat POST /api/v1/uploads/product-image (lihat API_CONTRACT.md v1.2).

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SOURCE_BYTES = 5 * 1024 * 1024
const MAX_DIMENSION = 1200
const JPEG_QUALITY = 0.8

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Gambar tidak dapat dibaca. Coba file lain.'))
    }
    image.src = url
  })
}

/**
 * Ubah file foto menjadi data URL JPEG berukuran kecil.
 * Melempar Error dengan pesan siap tampilkan ke pengguna.
 */
export async function fileToDataUrl(file: File): Promise<string> {
  if (!ACCEPTED.includes(file.type))
    throw new Error('Format foto harus JPG, PNG, atau WebP.')
  if (file.size > MAX_SOURCE_BYTES)
    throw new Error('Ukuran foto maksimal 5 MB.')

  const image = await loadImage(file)
  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Browser tidak mendukung pratinjau foto.')
  context.drawImage(image, 0, 0, width, height)

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}
