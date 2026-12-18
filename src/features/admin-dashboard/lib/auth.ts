import {
  loginWithAdminPinFn,
  logoutAdminSessionFn,
  verifyAdminSessionFn,
} from './server'

export const SESSION_TOKEN_STORAGE_KEY = 'sessionToken'

export function getStoredSessionToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const token = window.localStorage.getItem(SESSION_TOKEN_STORAGE_KEY)?.trim()
    return token ? token : null
  } catch {
    return null
  }
}

export function setStoredSessionToken(token: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SESSION_TOKEN_STORAGE_KEY, token)
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function clearStoredSessionToken(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(SESSION_TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage errors.
  }
}

export type VerifySessionOutcome =
  | { status: 'valid' }
  | { status: 'invalid'; message: string }
  | { status: 'error'; message: string }

export async function verifyAdminSession(
  sessionToken: string,
  signal?: AbortSignal,
): Promise<VerifySessionOutcome> {
  try {
    const result = await verifyAdminSessionFn({
      data: { sessionToken },
      signal,
    })

    if (result.ok) {
      return { status: 'valid' }
    }

    if (
      result.status === 401 ||
      result.status === 400 ||
      result.status === 422
    ) {
      return {
        status: 'invalid',
        message:
          result.message || 'Sesi admin tidak valid atau sudah berakhir.',
      }
    }

    return {
      status: 'error',
      message:
        result.message ||
        'Gagal memvalidasi sesi admin ke database. Silakan coba lagi.',
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    return {
      status: 'error',
      message: 'Tidak dapat terhubung ke server untuk memvalidasi sesi admin.',
    }
  }
}

export type LoginPinOutcome =
  { ok: true; sessionToken: string } | { ok: false; message: string }

export async function loginWithAdminPin(pin: string): Promise<LoginPinOutcome> {
  try {
    const result = await loginWithAdminPinFn({ data: { pin } })

    if (result.ok && result.data.sessionToken) {
      return { ok: true, sessionToken: result.data.sessionToken }
    }

    return {
      ok: false,
      message: !result.ok
        ? result.message
        : 'Autentikasi PIN gagal. Silakan coba lagi.',
    }
  } catch {
    return {
      ok: false,
      message:
        'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.',
    }
  }
}

export async function logoutAdminSession(sessionToken: string): Promise<void> {
  try {
    await logoutAdminSessionFn({ data: { sessionToken } })
  } catch {
    // Clearing localStorage still locks the browser immediately.
  }
}
