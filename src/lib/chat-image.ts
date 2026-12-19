const ALLOWED_CHAT_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

export const MAX_CHAT_IMAGE_INPUT_BYTES = 10 * 1024 * 1024
export const MAX_CHAT_IMAGE_UPLOAD_BYTES = 3 * 1024 * 1024
const MAX_CHAT_IMAGE_DIMENSION = 1280

export function validateChatImageFile(file: File): void {
  if (!ALLOWED_CHAT_IMAGE_TYPES.has(file.type)) {
    throw new Error('Pilih foto berformat JPG, PNG, atau WebP.')
  }
  if (file.size === 0) {
    throw new Error('File foto kosong. Pilih foto lain.')
  }
  if (file.size > MAX_CHAT_IMAGE_INPUT_BYTES) {
    throw new Error('Ukuran foto maksimal 10 MB sebelum kompresi.')
  }
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Foto gagal dikompres. Silakan pilih foto lain.'))
      },
      'image/jpeg',
      0.82,
    )
  })
}

export async function prepareChatImage(file: File): Promise<File> {
  validateChatImageFile(file)

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Foto tidak dapat dibuka. Pilih file gambar yang valid.')
  }

  try {
    const longestSide = Math.max(bitmap.width, bitmap.height)
    const needsCompression =
      file.size > 1024 * 1024 || longestSide > MAX_CHAT_IMAGE_DIMENSION

    if (!needsCompression) {
      if (file.size > MAX_CHAT_IMAGE_UPLOAD_BYTES) {
        throw new Error('Ukuran foto setelah diproses masih melebihi 3 MB.')
      }
      return file
    }

    const scale = Math.min(1, MAX_CHAT_IMAGE_DIMENSION / longestSide)
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')
    if (!context) throw new Error('Browser tidak mendukung pemrosesan foto.')
    context.drawImage(bitmap, 0, 0, width, height)

    const blob = await canvasToJpeg(canvas)
    if (blob.size > MAX_CHAT_IMAGE_UPLOAD_BYTES) {
      throw new Error('Ukuran foto hasil kompresi masih melebihi 3 MB.')
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'foto-chat'
    return new File([blob], `${baseName}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    })
  } finally {
    bitmap.close()
  }
}
