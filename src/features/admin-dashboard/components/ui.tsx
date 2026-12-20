import type { ReactNode } from 'react'

interface CardProps {
  title?: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  className?: string
  blueHeader?: boolean
  children?: ReactNode
}

export function Card({
  title,
  subtitle,
  children,
  className = '',
  action,
  blueHeader = false,
}: CardProps) {
  return (
    <section
      className={`min-w-0 border border-[var(--line)] bg-white p-5 ${className}`}
    >
      {(title || action) && (
        <div
          className={
            blueHeader
              ? '-mx-5 -mt-5 flex flex-wrap items-center justify-between gap-3 bg-[var(--brand-blue)] px-5 py-4'
              : 'flex flex-wrap items-start justify-between gap-2'
          }
        >
          <div className="min-w-0">
            {title && (
              <h3
                className={`text-[15px] font-semibold ${
                  blueHeader ? 'text-white' : 'text-[var(--sea-ink)]'
                }`}
              >
                {title}
              </h3>
            )}
            {subtitle && (
              <p
                className={`mt-0.5 text-[13px] ${
                  blueHeader
                    ? 'text-white/80'
                    : 'text-[var(--sea-ink-soft)]'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
          {action}
        </div>
      )}
      <div className={title ? 'mt-4' : ''}>{children}</div>
    </section>
  )
}

interface StatItem {
  label: string
  value: ReactNode
  hint?: string
  emphasis?: boolean
}

/** Deretan KPI dalam satu panel, dipisah garis tipis. */
export function StatStrip({ items }: { items: StatItem[] }) {
  const odd = items.length % 2 === 1
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3 lg:grid-cols-5">
      {items.map((s, index) => {
        const fillRow = odd && index === items.length - 1
        return (
          <div
            key={s.label}
            className={`min-w-0 bg-white p-4 sm:p-5 ${
              fillRow
                ? 'col-span-2 text-center sm:col-span-1 sm:text-left'
                : ''
            }`}
          >
            <p className="text-[13px] text-[var(--sea-ink-soft)]">{s.label}</p>
            <p
              className={`tabular-nums mt-1 text-[26px] leading-tight font-bold tracking-tight ${
                s.emphasis
                  ? 'text-[var(--brand-blue)]'
                  : 'text-[var(--sea-ink)]'
              }`}
            >
              {s.value}
            </p>
            {s.hint && (
              <p className="mt-1 text-xs text-[var(--sea-ink-soft)]">{s.hint}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function Loading({ text = 'Memuat data...' }: { text?: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-3 border border-[var(--line)] bg-white p-6 text-sm text-[var(--sea-ink-soft)]"
    >
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--brand-blue)] border-t-transparent motion-reduce:animate-none" />
      {text}
    </div>
  )
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message)
  }
  return String(error ?? 'Terjadi kesalahan tidak diketahui')
}

export function ErrorBox({
  error,
  hint,
}: {
  error?: unknown
  hint?: ReactNode
}) {
  return (
    <div
      role="alert"
      className="border border-critical/30 bg-critical/5 p-5 text-sm"
    >
      <p className="font-semibold text-critical">Data tidak dapat dimuat</p>
      <p className="mt-1 text-[var(--sea-ink)]">{errorMessage(error)}</p>
      {hint && <p className="mt-2 text-[var(--sea-ink-soft)]">{hint}</p>}
    </div>
  )
}

interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  label: string
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
}

export function Select({ label, value, onChange, options }: SelectProps) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[var(--sea-ink-soft)]">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border border-[var(--line)] bg-white px-3 py-2.5 text-sm font-normal text-[var(--sea-ink)] focus:border-[var(--brand-blue)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Badge({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold ${className}`}
    >
      {children}
    </span>
  )
}
