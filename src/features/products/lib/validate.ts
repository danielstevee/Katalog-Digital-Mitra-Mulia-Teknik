// Validasi form tambah produk. Pesan error dikembalikan per field
// agar bisa ditampilkan inline di bawah input terkait.
import type { ProductInput, ProductInputErrors } from './types'

import {
  hasProductImageExtension,
  PRODUCT_IMAGE_URL_ERROR,
} from './image-rules'

const NAME_MAX = 120
const DESCRIPTION_MAX = 3000

function isImageUrl(value: string): boolean {
  if (!value.startsWith('http://') && !value.startsWith('https://')) {
    return false
  }
  try {
    return hasProductImageExtension(new URL(value).pathname)
  } catch {
    return false
  }
}

export function validateProductInput(
  input: ProductInput,
  options: { requireImage?: boolean } = {},
): ProductInputErrors {
  const { requireImage = true } = options
  const errors: ProductInputErrors = {}

  const name = input.name.trim()
  if (!name) errors.name = 'Nama produk wajib diisi.'
  else if (name.length > NAME_MAX)
    errors.name = `Nama produk maksimal ${NAME_MAX} karakter.`

  const description = input.description.trim()
  if (!description) errors.description = 'Deskripsi wajib diisi.'
  else if (description.length > DESCRIPTION_MAX)
    errors.description = `Deskripsi maksimal ${DESCRIPTION_MAX} karakter.`

  if (input.price === null || !Number.isFinite(input.price))
    errors.price = 'Harga wajib diisi angka.'
  else if (input.price < 0) errors.price = 'Harga tidak boleh negatif.'
  else if (!Number.isInteger(input.price))
    errors.price = 'Harga harus berupa bilangan bulat (tanpa desimal).'

  if (!input.category.trim()) errors.category = 'Kategori wajib diisi.'

  const imageUrl = input.image_url?.trim() ?? ''
  if (!imageUrl) {
    if (requireImage)
      errors.image_url = 'Foto produk wajib diunggah atau diisi URL.'
  } else if (!isImageUrl(imageUrl)) {
    errors.image_url = PRODUCT_IMAGE_URL_ERROR
  }

  return errors
}

export function hasErrors(errors: ProductInputErrors): boolean {
  return Object.values(errors).some(Boolean)
}
