import { createServerFn } from '@tanstack/react-start'

import type { AdminAuthResult } from '@/server/admin-auth'

export type { AdminAuthResult }

export const loginWithAdminPinFn = createServerFn({ method: 'POST' })
  .validator((data: { pin: string }) => data)
  .handler(
    async ({ data }): Promise<AdminAuthResult<{ sessionToken: string }>> => {
      const [
        { getRequest, setResponseHeader },
        { getClientRateLimitKey, loginWithPinInDb, pinLoginSchema },
      ] = await Promise.all([
        import('@tanstack/react-start/server'),
        import('@/server/admin-auth'),
      ])

      setResponseHeader('Cache-Control', 'no-store')

      const parsed = pinLoginSchema.safeParse(data)
      if (!parsed.success) {
        return {
          ok: false,
          status: 422,
          message: parsed.error.issues[0]?.message ?? 'PIN tidak valid.',
        }
      }

      const clientKey = getClientRateLimitKey(getRequest())
      return loginWithPinInDb(parsed.data.pin, clientKey)
    },
  )

export const verifyAdminSessionFn = createServerFn({ method: 'POST' })
  .validator((data: { sessionToken: string }) => data)
  .handler(async ({ data }): Promise<AdminAuthResult<{ valid: true }>> => {
    const [
      { setResponseHeader },
      { sessionTokenSchema, verifyAdminSessionInDb },
    ] = await Promise.all([
      import('@tanstack/react-start/server'),
      import('@/server/admin-auth'),
    ])

    setResponseHeader('Cache-Control', 'no-store')

    const parsed = sessionTokenSchema.safeParse(data)
    if (!parsed.success) {
      return {
        ok: false,
        status: 401,
        message: 'Sesi admin tidak valid.',
      }
    }

    return verifyAdminSessionInDb(parsed.data.sessionToken)
  })

export const logoutAdminSessionFn = createServerFn({ method: 'POST' })
  .validator((data: { sessionToken: string }) => data)
  .handler(async ({ data }): Promise<AdminAuthResult<{ revoked: true }>> => {
    const [
      { setResponseHeader },
      { revokeAdminSessionInDb, sessionTokenSchema },
    ] = await Promise.all([
      import('@tanstack/react-start/server'),
      import('@/server/admin-auth'),
    ])

    setResponseHeader('Cache-Control', 'no-store')

    const parsed = sessionTokenSchema.safeParse(data)
    if (!parsed.success) {
      return { ok: true, data: { revoked: true } }
    }

    return revokeAdminSessionInDb(parsed.data.sessionToken)
  })
