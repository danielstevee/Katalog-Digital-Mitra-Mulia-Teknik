import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'

import {
  jsonError,
  methodNotAllowed,
  optionsResponse,
} from '@/server/product-api'

const ALLOW = 'GET, OPTIONS'
const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(1000),
  limit: z.coerce.number().int().min(1).max(20).default(5),
})

function getAiBaseUrl(): string {
  const configured = process.env.AI_BASE_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  return process.env.NODE_ENV === 'production' ? '' : 'http://127.0.0.1:8000'
}

function methodNotAllowedHandler() {
  return methodNotAllowed(ALLOW)
}

export const Route = createFileRoute('/api/v1/ai/search/semantic')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const parsed = searchQuerySchema.safeParse({
          q: url.searchParams.get('q'),
          limit: url.searchParams.get('limit') ?? undefined,
        })
        if (!parsed.success) {
          return jsonError(
            'Parameter pencarian tidak valid.',
            422,
            parsed.error.flatten(),
          )
        }

        const baseUrl = getAiBaseUrl()
        if (!baseUrl) {
          return jsonError(
            'Layanan pencarian sedang tidak tersedia. Silakan coba lagi beberapa saat.',
            503,
          )
        }

        const target = new URL(`${baseUrl}/api/v1/ai/search/semantic`)
        target.searchParams.set('q', parsed.data.q)
        target.searchParams.set('limit', String(parsed.data.limit))

        try {
          const response = await fetch(target, {
            method: 'GET',
            signal: AbortSignal.timeout(8_000),
          })
          const payload: unknown = await response.json()
          return Response.json(payload, { status: response.status })
        } catch {
          return jsonError(
            'Layanan pencarian AI sedang tidak tersedia. Silakan coba lagi sebentar.',
            503,
          )
        }
      },
      POST: methodNotAllowedHandler,
      PUT: methodNotAllowedHandler,
      PATCH: methodNotAllowedHandler,
      DELETE: methodNotAllowedHandler,
      OPTIONS: () => optionsResponse(ALLOW),
    },
  },
})
