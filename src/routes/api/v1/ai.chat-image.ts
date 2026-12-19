import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'

import { checkRateLimit, getClientIpFromRequest } from '@/server/rate-limit'
import {
  jsonError,
  methodNotAllowed,
  optionsResponse,
} from '@/server/product-api'

const ALLOW = 'POST, OPTIONS'
const IMAGE_CHAT_RATE_LIMIT = { limit: 6, windowMs: 60 * 1000 }
const MAX_IMAGE_BYTES = 3 * 1024 * 1024
const MAX_REQUEST_BYTES = Math.floor(3.5 * 1024 * 1024)
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const historySchema = z
  .array(
    z
      .object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1).max(1500),
      })
      .strict(),
  )
  .max(6)

function getAiBaseUrl(): string {
  return (process.env.AI_BASE_URL?.trim() || 'http://127.0.0.1:8000').replace(
    /\/+$/,
    '',
  )
}

function methodNotAllowedHandler() {
  return methodNotAllowed(ALLOW)
}

export const Route = createFileRoute('/api/v1/ai/chat-image')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const limit = checkRateLimit(
          `ai:chat-image:${getClientIpFromRequest(request)}`,
          IMAGE_CHAT_RATE_LIMIT,
        )
        if (!limit.ok) {
          return jsonError(
            'Terlalu banyak permintaan foto. Silakan coba lagi sebentar.',
            429,
            null,
            { 'Retry-After': String(limit.retryAfterSeconds) },
          )
        }

        const contentType = request.headers.get('content-type') ?? ''
        if (!contentType.toLowerCase().includes('multipart/form-data')) {
          return jsonError('Request harus berupa multipart/form-data.', 415)
        }

        const contentLength = Number(request.headers.get('content-length') ?? 0)
        if (contentLength > MAX_REQUEST_BYTES) {
          return jsonError('Ukuran foto maksimal 3 MB.', 413)
        }

        let form: FormData
        try {
          form = await request.formData()
        } catch {
          return jsonError('Form upload foto tidak valid.', 400)
        }

        const image = form.get('image')
        if (!(image instanceof File)) {
          return jsonError('File foto tidak ditemukan.', 400)
        }
        if (!ALLOWED_IMAGE_TYPES.has(image.type)) {
          return jsonError('Format foto harus JPG, PNG, atau WebP.', 415)
        }
        if (image.size === 0) {
          return jsonError('File foto kosong.', 400)
        }
        if (image.size > MAX_IMAGE_BYTES) {
          return jsonError('Ukuran foto maksimal 3 MB.', 413)
        }

        const messageValue = form.get('message')
        const message = typeof messageValue === 'string' ? messageValue : ''
        if (message.length > 500) {
          return jsonError('Keterangan foto maksimal 500 karakter.', 422)
        }

        const historyValue = form.get('history')
        let history: z.infer<typeof historySchema> = []
        if (typeof historyValue === 'string' && historyValue.trim()) {
          let parsedHistory: unknown
          try {
            parsedHistory = JSON.parse(historyValue)
          } catch {
            return jsonError(
              'Format history harus berupa JSON yang valid.',
              422,
            )
          }
          const validatedHistory = historySchema.safeParse(parsedHistory)
          if (!validatedHistory.success) {
            return jsonError(
              'Format history tidak valid atau melebihi 6 pesan.',
              422,
              validatedHistory.error.flatten(),
            )
          }
          history = validatedHistory.data
        }

        const upstreamForm = new FormData()
        upstreamForm.set('image', image, image.name || 'chat-image')
        upstreamForm.set('message', message)
        upstreamForm.set('history', JSON.stringify(history))

        try {
          const response = await fetch(
            `${getAiBaseUrl()}/api/v1/ai/chat-image`,
            {
              method: 'POST',
              body: upstreamForm,
              signal: AbortSignal.timeout(30_000),
            },
          )
          const payload: unknown = await response.json()
          return Response.json(payload, { status: response.status })
        } catch {
          return jsonError(
            'Layanan analisis foto sedang sulit dihubungi. Silakan coba lagi atau kirim foto melalui WhatsApp.',
            503,
          )
        }
      },
      GET: methodNotAllowedHandler,
      HEAD: methodNotAllowedHandler,
      PUT: methodNotAllowedHandler,
      PATCH: methodNotAllowedHandler,
      DELETE: methodNotAllowedHandler,
      OPTIONS: () => optionsResponse(ALLOW),
    },
  },
})
