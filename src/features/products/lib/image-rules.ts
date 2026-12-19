export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export const PRODUCT_IMAGE_EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export const PRODUCT_IMAGE_MIME_TYPES = Object.keys(
  PRODUCT_IMAGE_EXTENSION_BY_MIME,
)

/** Lowercase extensions matched against URL pathnames and fallback reverse. */
export const PRODUCT_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']

export const PRODUCT_IMAGE_FORMAT_ERROR =
  'Format foto harus JPG, PNG, atau WebP.'

export const PRODUCT_IMAGE_SIZE_ERROR =
  'Ukuran foto harus lebih dari 0 dan maksimal 5 MB.'

export const PRODUCT_IMAGE_URL_ERROR =
  'URL foto harus diawali http:// atau https:// dan berakhiran .jpg, .jpeg, .png, atau .webp.'

export function hasProductImageExtension(pathname: string): boolean {
  const lower = pathname.toLowerCase()
  return PRODUCT_IMAGE_EXTENSIONS.some((extension) => lower.endsWith(extension))
}

/** Client-side pre-check; the upload API re-validates every file server-side. */
export function validateProductImageFile(file: File): string | null {
  if (!PRODUCT_IMAGE_MIME_TYPES.includes(file.type)) {
    return PRODUCT_IMAGE_FORMAT_ERROR
  }
  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
    return PRODUCT_IMAGE_SIZE_ERROR
  }
  return null
}
