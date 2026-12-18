import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'

import {
  jsonError,
  jsonSuccess,
  methodNotAllowed,
  optionsResponse,
  readJsonBody,
} from '@/server/product-api'
import {
  checkRateLimit,
  getClientIpFromRequest,
  AI_RATE_LIMIT,
} from '@/server/rate-limit'
import { predictSentiment } from '@/server/sentiment'

const ALLOW = 'POST, OPTIONS'
const methodNotAllowedHandler = () => methodNotAllowed(ALLOW)

export const analyzeSentimentSchema = z
  .object({
    message: z.string().trim().min(1).max(2000),
  })
  .strict()

export const Route = createFileRoute('/api/v1/ai/sentiment')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const limit = checkRateLimit(
          `ai:sentiment:${getClientIpFromRequest(request)}`,
          AI_RATE_LIMIT,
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

        const body = await readJsonBody(request)
        if ('response' in body) return body.response

        const parsed = analyzeSentimentSchema.safeParse(body.value)
        if (!parsed.success) {
          return jsonError(
            'Data sentimen tidak valid.',
            422,
            parsed.error.flatten(),
          )
        }

        try {
          const hasil = predictSentiment(parsed.data.message)
          return jsonSuccess(
            { label: hasil.label, score: hasil.score },
            'Sentiment analyzed successfully',
          )
        } catch (error) {
          console.error('[POST /api/v1/ai/sentiment]', error)
          return jsonError('Analisis sentimen gagal dijalankan.', 500)
        }
      },
      OPTIONS: () => optionsResponse(ALLOW),
      GET: methodNotAllowedHandler,
      PUT: methodNotAllowedHandler,
      PATCH: methodNotAllowedHandler,
      DELETE: methodNotAllowedHandler,
    },
  },
})
