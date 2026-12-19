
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

export default function AdminPinGate({
  children,
}: {
  children: ReactNode
}) {
  const [status, setStatus] = useState<AuthGateStatus>('checking')
  const [pinValue, setPinValue] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)

  const pinInputRef = useRef<HTMLInputElement | null>(null)

  // Validate stored admin session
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
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }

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

  // Listen for session changes from other tabs
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (
        event.key !== SESSION_TOKEN_STORAGE_KEY &&
        event.key !== null
      ) {
        return
      }

      if (!event.newValue) {
        setStatus('locked')
        return
      }

      void validateStoredSession()
    }

    window.addEventListener('storage', handleStorage)

    return () => window.removeEventListener('storage', handleStorage)
  }, [validateStoredSession])

  // Logout admin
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

  // Submit PIN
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

  // Render dashboard after authentication
  if (status === 'authenticated') {
    return (
      <AdminAuthContext.Provider value={{ logout }}>
        {children}
      </AdminAuthContext.Provider>
    )
  }

  return (
    <div className="flex min-h-dvh w-full bg-white">

      {/* LEFT SIDE - INDUSTRIAL IMAGE */}
      <div className="relative hidden overflow-hidden lg:block lg:w-[56%] xl:w-[58%]">
        <img
          src="/admin.png"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      </div>

      {/* RIGHT SIDE - WHITE LOGIN PANEL */}
      <div className="flex flex-1 items-center justify-center bg-white px-6 py-12 sm:px-10">

        <div className="flex w-full max-w-md flex-col">
          {/* COMPANY LOGO */}
          <img
            src="/logo.svg"
            alt="CV. Mitra Mulia Teknik"
            className="mb-8 h-auto w-[260px] object-contain max-[820px]:w-[200px] max-[640px]:w-[160px]"
          />

          {/* MAIN TITLE */}
          <h1 className="mt-0 mb-0 text-[34px] leading-[1.15] font-bold tracking-[-0.02em] text-[var(--sea-ink)] sm:text-[38px]">
            Akses Dashboard Admin
          </h1>

          {/* COMPANY NAME */}
          <p className="mt-3 mb-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
            CV. Mitra Mulia Teknik, Surabaya
          </p>

          {/* CHECKING SESSION */}
          {status === 'checking' && (
            <div
              role="status"
              className="mt-8 flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--line)] bg-white px-6 py-10 text-center"
            >
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--brand-blue)] border-t-transparent motion-reduce:animate-none" />

              <p className="m-0 text-sm font-medium text-[var(--sea-ink)]">
                Memverifikasi sesi admin…
              </p>

              <p className="m-0 text-xs leading-5 text-[var(--sea-ink-soft)]">
                Memastikan token sesi valid di database sebelum membuka
                dashboard.
              </p>
            </div>
          )}

          {/* SESSION ERROR */}
          {status === 'error' && (
            <div className="mt-8 space-y-4">
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-white p-4 text-sm"
              >
                <ShieldAlert
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-blue)]"
                  aria-hidden="true"
                />

                <div>
                  <p className="m-0 font-semibold text-[var(--brand-blue)]">
                    Validasi sesi gagal
                  </p>

                  <p className="mt-1 mb-0 text-[var(--sea-ink)]">
                    {validationError ||
                      'Terjadi kendala saat memvalidasi sesi ke database.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void validateStoredSession()}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--brand-blue)] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)]"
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
                  className="inline-flex items-center justify-center rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--brand-blue)] transition-colors hover:bg-[var(--link-bg-hover)]"
                >
                  Masukkan PIN
                </button>
              </div>
            </div>
          )}

          {/* PIN LOGIN */}
          {status === 'locked' && (
            <form
              onSubmit={handleSubmit}
              className="mt-8 space-y-0"
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-pin-input"
                  className="block text-[13px] font-medium text-[var(--sea-ink-soft)]"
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

                      if (errorMessage) {
                        setErrorMessage(null)
                      }
                    }}
                    placeholder="Masukkan PIN"
                    disabled={submitting}
                    aria-invalid={errorMessage ? true : undefined}
                    className="w-full rounded-xl border border-[var(--line)] bg-white py-3.5 pr-12 pl-5 text-base font-semibold tracking-[0.22em] text-[var(--sea-ink)] placeholder:font-normal placeholder:tracking-normal placeholder:text-[var(--sea-ink-soft)] focus:border-[var(--brand-blue)] focus:outline-none disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPin((prev) => !prev)}
                    aria-label={
                      showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'
                    }
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-2 text-[var(--sea-ink-soft)] transition-colors hover:bg-[var(--line)] hover:text-[var(--sea-ink)]"
                  >
                    {showPin ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

{/* ERROR MESSAGE */}
{errorMessage && (
  <p
    role="alert"
    className="mt-4 mb-0 text-sm font-medium leading-5 text-critical"
  >
    {errorMessage}
  </p>
)}

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                disabled={submitting}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-blue)] px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)] active:bg-[var(--brand-blue)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent motion-reduce:animate-none" />
                    Memverifikasi PIN…
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    Masuk ke Dashboard
                  </>
                )}
              </button>
                          {/* FOOTER */}
<p className="mt-8 mb-0 text-center text-xs text-[var(--sea-ink-soft)]">
  &copy; 2026 CV. Mitra Mulia Teknik
</p>
            </form>
          )}

        </div>
      </div>
    </div>
  )
}
