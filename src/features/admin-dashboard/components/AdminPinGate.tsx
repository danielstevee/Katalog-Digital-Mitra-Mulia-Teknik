import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Eye, EyeOff, Lock, RefreshCw, ShieldAlert } from 'lucide-react'

import Logo from '@/features/admin-dashboard/components/Logo'
import {
  SESSION_TOKEN_STORAGE_KEY,
  clearStoredSessionToken,
  getStoredSessionToken,
  loginWithAdminPin,
  logoutAdminSession,
  setStoredSessionToken,
  verifyAdminSession,
} from '@/features/admin-dashboard/lib/auth'

type AuthGateStatus = 'checking' | 'locked' | 'error' | 'authenticated'

interface AdminAuthContextValue {
  logout: () => Promise<void>
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) {
    throw new Error('useAdminAuth harus digunakan di dalam AdminPinGate.')
  }
  return ctx
}

export default function AdminPinGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthGateStatus>('checking')
  const [pinValue, setPinValue] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const pinInputRef = useRef<HTMLInputElement | null>(null)

  const validateStoredSession = useCallback(async (signal?: AbortSignal) => {
    const token = getStoredSessionToken()
    if (!token) {
      setValidationError(null)
      setStatus('locked')
      return
    }

    setStatus('checking')
    setValidationError(null)

    try {
      const outcome = await verifyAdminSession(token, signal)
      if (signal?.aborted) return

      if (outcome.status === 'valid') {
        setErrorMessage(null)
        setStatus('authenticated')
        return
      }

      if (outcome.status === 'invalid') {
        clearStoredSessionToken()
        setErrorMessage(
          'Sesi admin Anda telah berakhir. Silakan masukkan PIN kembali.',
        )
        setStatus('locked')
        return
      }

      setValidationError(outcome.message)
      setStatus('error')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setValidationError('Gagal memvalidasi sesi admin.')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void validateStoredSession(controller.signal)
    return () => controller.abort()
  }, [validateStoredSession])

  useEffect(() => {
    if (status === 'locked') {
      pinInputRef.current?.focus()
    }
  }, [status])

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== SESSION_TOKEN_STORAGE_KEY && event.key !== null) return
      if (!event.newValue) {
        setStatus('locked')
        return
      }
      void validateStoredSession()
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [validateStoredSession])

  const logout = useCallback(async () => {
    const token = getStoredSessionToken()
    clearStoredSessionToken()
    setPinValue('')
    setErrorMessage(null)
    setStatus('locked')
    if (token) {
      await logoutAdminSession(token)
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = pinValue.trim()
    if (!trimmed) {
      setErrorMessage('Masukkan PIN admin terlebih dahulu.')
      pinInputRef.current?.focus()
      return
    }

    setSubmitting(true)
    setErrorMessage(null)

    const outcome = await loginWithAdminPin(trimmed)
    setSubmitting(false)

    if (!outcome.ok) {
      setErrorMessage(outcome.message)
      pinInputRef.current?.focus()
      pinInputRef.current?.select()
      return
    }

    setStoredSessionToken(outcome.sessionToken)
    setPinValue('')
    setErrorMessage(null)
    setStatus('authenticated')
  }

  if (status === 'authenticated') {
    return (
      <AdminAuthContext.Provider value={{ logout }}>
        {children}
      </AdminAuthContext.Provider>
    )
  }

  return (
    <div className="flex min-h-[calc(100vh-76px)] items-center justify-center bg-page px-4 py-12 text-ink">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white shadow-[0_8px_28px_rgba(12,45,87,0.08)]">
        <div className="bg-navy px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10 shrink-0" />
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                Akses Dashboard Admin
              </h1>
              <p className="text-xs text-white/75">
                CV. Mitra Mulia Teknik, Surabaya
              </p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {status === 'checking' && (
            <div
              role="status"
              className="flex flex-col items-center justify-center gap-3 py-8 text-center"
            >
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" />
              <p className="text-sm font-medium text-ink">
                Memverifikasi sesi admin...
              </p>
              <p className="text-xs text-ink-2">
                Memastikan token sesi valid di database sebelum membuka
                dashboard.
              </p>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-critical/30 bg-critical/5 p-4 text-sm"
              >
                <ShieldAlert
                  className="mt-0.5 h-5 w-5 shrink-0 text-critical"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-critical">
                    Validasi sesi gagal
                  </p>
                  <p className="mt-1 text-ink">
                    {validationError ||
                      'Terjadi kendala saat memvalidasi sesi ke database.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void validateStoredSession()}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-2"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Coba validasi lagi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearStoredSessionToken()
                    setValidationError(null)
                    setStatus('locked')
                  }}
                  className="inline-flex items-center justify-center rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-page"
                >
                  Masukkan PIN
                </button>
              </div>
            </div>
          )}

          {status === 'locked' && (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-pin-input"
                  className="block text-[13px] font-medium text-ink-2"
                >
                  PIN Admin
                </label>
                <div className="relative">
                  <input
                    ref={pinInputRef}
                    id="admin-pin-input"
                    name="pin"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="current-password"
                    value={pinValue}
                    onChange={(event) => {
                      setPinValue(event.target.value)
                      if (errorMessage) setErrorMessage(null)
                    }}
                    placeholder="Masukkan PIN"
                    disabled={submitting}
                    aria-invalid={errorMessage ? true : undefined}
                    className="w-full rounded-xl border border-line bg-white py-3 pr-11 pl-4 text-base font-semibold tracking-[0.22em] text-ink placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-2/60 focus:border-brand focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((prev) => !prev)}
                    aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-ink-2 hover:bg-page hover:text-ink"
                  >
                    {showPin ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="rounded-xl border border-critical/30 bg-critical/5 px-3.5 py-2.5 text-xs font-medium text-critical"
                >
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-navy-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Memverifikasi PIN...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    Masuk ke Dashboard
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
