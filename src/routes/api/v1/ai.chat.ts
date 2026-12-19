import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'

import { checkRateLimit, getClientIpFromRequest } from '@/server/rate-limit'
import {
  jsonError,
  methodNotAllowed,
  optionsResponse,
  readJsonBody,
} from '@/server/product-api'

const ALLOW = 'POST, OPTIONS'
const CHAT_RATE_LIMIT = { limit: 20, windowMs: 60 * 1000 }
const chatRequestSchema = z
  .object({
    message: z.string().trim().min(1).max(1000),
    history: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            content: z.string().min(1).max(1500),
          })
          .strict(),
      )
      .max(10)
      .optional(),
  })
  .strict()

function getAiBaseUrl(): string {
  const configured = process.env.AI_BASE_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  return process.env.NODE_ENV === 'production' ? '' : 'http://127.0.0.1:8000'
}

function methodNotAllowedHandler() {
  return methodNotAllowed(ALLOW)
}

export const Route = createFileRoute('/api/v1/ai/chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const clientIp = getClientIpFromRequest(request)
        const limit = checkRateLimit(`ai:chat:${clientIp}`, CHAT_RATE_LIMIT)
        if (!limit.ok) {
          return jsonError(
            'Terlalu banyak pesan. Silakan coba lagi sebentar.',
            429,
            null,
            { 'Retry-After': String(limit.retryAfterSeconds) },
          )
        }

        const body = await readJsonBody(request)
        if ('response' in body) return body.response

        const parsed = chatRequestSchema.safeParse(body.value)
        if (!parsed.success) {
          return jsonError(
            'Format pesan chat tidak valid.',
            422,
            parsed.error.flatten(),
          )
        }

        const baseUrl = getAiBaseUrl()
        if (!baseUrl) {
          return jsonError(
            'Layanan asisten sedang tidak tersedia. Silakan coba lagi beberapa saat.',
            503,
          )
        }

        try {
          const response = await fetch(`${baseUrl}/api/v1/ai/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: parsed.data.message,
              history: parsed.data.history ?? [],
            }),
            signal: AbortSignal.timeout(20_000),
          })
          const payload: unknown = await response.json()
          return Response.json(payload, { status: response.status })
        } catch {
          return jsonError(
            'Asisten sedang sulit dihubungi. Silakan coba lagi atau hubungi kami melalui WhatsApp.',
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
