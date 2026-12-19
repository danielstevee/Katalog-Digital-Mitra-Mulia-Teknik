import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'

import { getDb } from '@/db'
import { whatsappClicks } from '@/db/schema'
import { jsonError, jsonSuccess, readJsonBody } from '@/server/product-api'

export const trackWhatsAppClickSchema = z
  .object({
    product_id: z.number().int().positive().nullable().optional(),
    source: z.string().trim().min(1).max(50),
  })
  .strict()

export const Route = createFileRoute('/api/v1/whatsapp-clicks')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await readJsonBody(request)
        if ('response' in body) return body.response

        const parsed = trackWhatsAppClickSchema.safeParse(body.value)
        if (!parsed.success) {
          return jsonError(
            'Data klik WhatsApp tidak valid.',
            422,
            parsed.error.flatten(),
          )
        }

        try {
          const db = getDb()
          await db.insert(whatsappClicks).values({
            productId: parsed.data.product_id ?? null,
            source: parsed.data.source,
          })

          return jsonSuccess(
            { tracked: true },
            'WhatsApp click tracked successfully',
            201,
          )
        } catch (error) {
          console.error('[POST /api/v1/whatsapp-clicks]', error)
          return jsonError('Gagal mencatat klik WhatsApp.', 500)
        }
      },
    },
  },
})
