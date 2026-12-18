import { createFileRoute } from '@tanstack/react-router'

import { jsonError } from '@/server/product-api'

function apiNotFound() {
  return jsonError('Endpoint API tidak ditemukan.', 404)
}

export const Route = createFileRoute('/api/$')({
  server: {
    handlers: {
      GET: apiNotFound,
      POST: apiNotFound,
      PUT: apiNotFound,
      PATCH: apiNotFound,
      DELETE: apiNotFound,
      HEAD: apiNotFound,
      OPTIONS: apiNotFound,
    },
  },
})
