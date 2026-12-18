import { randomUUID } from 'node:crypto'
import { createFileRoute } from '@tanstack/react-router'

import {
  checkRateLimit,
  getClientIpFromRequest,
  WRITE_RATE_LIMIT,
} from '@/server/rate-limit'
import {
  jsonError,
  jsonSuccess,
  requireAdminSecret,
} from '@/server/product-api'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const

export const Route = createFileRoute('/api/v1/uploads/product-image')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authError = requireAdminSecret(request)
        if (authError) return authError

        const limit = checkRateLimit(
          `uploads:write:${getClientIpFromRequest(request)}`,
          WRITE_RATE_LIMIT,
        )
        if (!limit.ok) {
          return jsonError(
            'Terlalu banyak permintaan. Coba lagi nanti.',
            429,
            null,
            {
              'Retry-After': String(limit.retryAfterSeconds),
            },
          )
        }

        const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '')
        const supabaseKey = (
          process.env.SUPABASE_SECRET_KEY ||
          process.env.SUPABASE_SERVICE_ROLE_KEY
        )?.trim()
        const bucket =
          process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'Gambar Produk'

        if (!supabaseUrl || !supabaseKey) {
          return jsonError(
            'Upload foto membutuhkan SUPABASE_URL dan SUPABASE_SECRET_KEY (atau SUPABASE_SERVICE_ROLE_KEY).',
            503,
          )
        }

        const contentLength = Number(request.headers.get('content-length') || 0)
        if (contentLength > MAX_IMAGE_BYTES + 256 * 1024) {
          return jsonError(
            'Ukuran request terlalu besar; foto maksimal 5 MB.',
            413,
          )
        }

        let form: FormData
        try {
          form = await request.formData()
        } catch {
          return jsonError('Request harus berupa multipart/form-data.', 400)
        }

        const file = form.get('file')
        if (!(file instanceof File)) {
          return jsonError('File foto tidak ditemukan.', 400)
        }

        if (!(file.type in IMAGE_TYPES)) {
          return jsonError('Format foto harus JPG, PNG, atau WebP.', 422)
        }
        if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
          return jsonError(
            'Ukuran foto harus lebih dari 0 dan maksimal 5 MB.',
            413,
          )
        }

        const extension = IMAGE_TYPES[file.type as keyof typeof IMAGE_TYPES]
        const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer())
        const isJpeg =
          file.type === 'image/jpeg' &&
          signature[0] === 0xff &&
          signature[1] === 0xd8 &&
          signature[2] === 0xff
        const isPng =
          file.type === 'image/png' &&
          signature[0] === 0x89 &&
          signature[1] === 0x50 &&
          signature[2] === 0x4e &&
          signature[3] === 0x47 &&
          signature[4] === 0x0d &&
          signature[5] === 0x0a &&
          signature[6] === 0x1a &&
          signature[7] === 0x0a
        const isWebp =
          file.type === 'image/webp' &&
          String.fromCharCode(...signature.slice(0, 4)) === 'RIFF' &&
          String.fromCharCode(...signature.slice(8, 12)) === 'WEBP'

        if (!isJpeg && !isPng && !isWebp) {
          return jsonError(
            'Isi file tidak sesuai dengan format gambar yang diizinkan.',
            422,
          )
        }

        const objectPath = `products/${randomUUID()}.${extension}`
        const encodedPath = objectPath
          .split('/')
          .map((segment) => encodeURIComponent(segment))
          .join('/')

        try {
          const uploadHeaders: Record<string, string> = {
            apikey: supabaseKey,
            'Content-Type': file.type,
            'x-upsert': 'false',
          }
          if (!supabaseKey.startsWith('sb_')) {
            uploadHeaders.Authorization = `Bearer ${supabaseKey}`
          }

          const uploadResponse = await fetch(
            `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath}`,
            {
              method: 'POST',
              headers: uploadHeaders,
              body: await file.arrayBuffer(),
            },
          )

          if (!uploadResponse.ok) {
            const details = await uploadResponse.text()
            console.error('[POST /api/v1/uploads/product-image]', details)
            return jsonError('Supabase Storage gagal menyimpan foto.', 502)
          }

          const imageUrl = `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encodedPath}`
          return jsonSuccess(
            { image_url: imageUrl },
            'Image uploaded successfully',
            201,
          )
        } catch (error) {
          console.error('[POST /api/v1/uploads/product-image]', error)
          return jsonError('Gagal mengunggah foto produk.', 502)
        }
      },
    },
  },
})
