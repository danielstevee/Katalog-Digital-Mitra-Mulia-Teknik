import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  Card,
  ErrorBox,
  Loading,
  StatStrip,
} from '@/features/admin-dashboard/components/ui'
import { dec, monthLabel, num } from '@/features/admin-dashboard/lib/format'
import type { DashboardStats } from '@/features/admin-dashboard/lib/api'
import { fetchDashboardStats } from '@/features/admin-dashboard/lib/api'

type StatsState =
  | { status: 'loading'; data: null; error: null }
  | { status: 'ready'; data: DashboardStats; error: null }
  | { status: 'error'; data: null; error: unknown }

const AXIS = { fontSize: 12, fill: '#666666' }

// Warna konsisten dengan halaman Risiko batal: hijau → kuning → merah.
const RATING_COLORS: Record<number, string> = {
  5: '#0aac23',
  4: '#0aac23',
  3: '#fbb315',
  2: '#dc3c3d',
  1: '#dc3c3d',
}

const SENTIMENT_COLORS = {
  positive: '#0aac23',
  negative: '#dc3c3d',
  neutral: '#c2c2c2',
  unlabeled: '#e5e7eb',
}

const SOURCE_LABELS: Record<string, string> = {
  contact: 'Halaman kontak',
  product_inquiry: 'Dialog produk',
  review_share: 'Bagikan ulasan',
  unknown: 'Sumber lain',
}

const HINT =
  'Pastikan aplikasi dan PostgreSQL berjalan, lalu muat ulang halaman.'

function ratingLabel(value: number | null): string {
  if (value === null) return '—'
  return dec(value, 1)
}

function EmptyCard({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <Card title={title}>
      <div className="flex min-h-[180px] items-center justify-center rounded-xl border border-dashed border-line bg-page/50 p-5 text-center text-sm text-ink-2">
        {children}
      </div>
    </Card>
  )
}

export default function OverviewPage() {
  const [state, setState] = useState<StatsState>({
    status: 'loading',
    data: null,
    error: null,
  })

  useEffect(() => {
    let alive = true
    fetchDashboardStats()
      .then((data) => {
        if (alive) setState({ status: 'ready', data, error: null })
      })
      .catch((error: unknown) => {
        if (alive) setState({ status: 'error', data: null, error })
      })
    return () => {
      alive = false
    }
  }, [])

  if (state.status === 'loading') return <Loading />
  if (state.status === 'error')
    return <ErrorBox error={state.error} hint={HINT} />

  const stats = state.data
  const hasFeedback = stats.total_feedback > 0
  const hasClicks = stats.whatsapp_clicks > 0

  const sentimentData = [
    {
      name: 'Positif',
      value: stats.sentiment_summary.positive,
      color: SENTIMENT_COLORS.positive,
    },
    {
      name: 'Negatif',
      value: stats.sentiment_summary.negative,
      color: SENTIMENT_COLORS.negative,
    },
    {
      name: 'Netral',
      value: stats.sentiment_summary.neutral,
      color: SENTIMENT_COLORS.neutral,
    },
    {
      name: 'Tanpa label',
      value: stats.sentiment_summary.unlabeled,
      color: SENTIMENT_COLORS.unlabeled,
    },
  ].filter((d) => d.value > 0)

  const sourceData = stats.clicks_by_source.map((d) => ({
    ...d,
    label: SOURCE_LABELS[d.source] ?? d.source,
  }))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-lg font-bold text-navy">
          Ringkasan katalog &amp; umpan balik
        </h2>
        <p className="text-sm text-ink-2">
          Data langsung dari backend · diperbarui saat halaman dimuat
        </p>
      </div>

      <StatStrip
        items={[
          { label: 'Total Produk', value: num(stats.total_products) },
          { label: 'Total Feedback', value: num(stats.total_feedback) },
          {
            label: 'Klik WhatsApp',
            value: num(stats.whatsapp_clicks),
            emphasis: true,
          },
          {
            label: 'Produk paling diminati',
            value: stats.top_product ? (
              <span
                className="block max-w-full truncate"
                title={stats.top_product.name}
              >
                {stats.top_product.name}
              </span>
            ) : (
              '—'
            ),
            hint: stats.top_product
              ? `${num(stats.top_product.feedback_count)} feedback`
              : 'Belum ada feedback',
          },
          {
            label: 'Rating rata-rata',
            value: ratingLabel(stats.average_rating),
            hint: stats.average_rating !== null ? 'dari 1 sampai 5' : undefined,
          },
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {hasFeedback ? (
          <Card
            title="Distribusi rating"
            subtitle="Jumlah feedback per bintang"
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={stats.rating_distribution}
                margin={{ top: 16, right: 16, left: -16, bottom: 0 }}
              >
                <CartesianGrid stroke="#e7e7e7" vertical={false} />
                <XAxis
                  dataKey="rating"
                  tickFormatter={(v) => `${v}★`}
                  tick={AXIS}
                  axisLine={{ stroke: '#c2c2c2' }}
                  tickLine={false}
                />
                <YAxis
                  tick={AXIS}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  formatter={(v) => [`${v} feedback`, 'Jumlah']}
                  labelFormatter={(v) => `Rating ${v} bintang`}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={40}>
                  {stats.rating_distribution.map((d) => (
                    <Cell key={d.rating} fill={RATING_COLORS[d.rating]} />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="top"
                    fontSize={11}
                    fill="#666666"
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        ) : (
          <EmptyCard title="Distribusi rating">
            Belum ada feedback — kirim tautan ulasan ke pelanggan untuk mulai
            mengumpulkan penilaian.
          </EmptyCard>
        )}

        {hasFeedback ? (
          <Card title="Sentimen feedback" subtitle="Hasil analisis sentimen">
            <div className="flex flex-wrap items-center gap-6">
              <ResponsiveContainer width="55%" height={220}>
                <PieChart>
                  <Pie
                    data={sentimentData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={85}
                    paddingAngle={2}
                  >
                    {sentimentData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, name) => [`${v} feedback`, name]} />
                </PieChart>
              </ResponsiveContainer>
              <ul className="space-y-2 text-sm">
                {sentimentData.map((d) => (
                  <li key={d.name} className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-sm"
                      style={{ backgroundColor: d.color }}
                      aria-hidden="true"
                    />
                    <span className="text-ink-2">{d.name}</span>
                    <span className="font-semibold text-navy tabular-nums">
                      {num(d.value)}
                    </span>
                  </li>
                ))}
                {sentimentData.length === 0 && (
                  <li className="text-ink-2">Belum ada sentimen tercatat.</li>
                )}
              </ul>
            </div>
          </Card>
        ) : (
          <EmptyCard title="Sentimen feedback">
            Analisis sentimen muncul setelah feedback pelanggan masuk.
          </EmptyCard>
        )}
      </div>

      {hasFeedback ? (
        <Card title="Tren feedback per bulan" subtitle="12 bulan terakhir">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart
              data={stats.feedback_monthly}
              margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
            >
              <CartesianGrid stroke="#e7e7e7" vertical={false} />
              <XAxis
                dataKey="month"
                tickFormatter={(label) => monthLabel(String(label))}
                tick={AXIS}
                axisLine={{ stroke: '#c2c2c2' }}
                tickLine={false}
              />
              <YAxis
                tick={AXIS}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                labelFormatter={(label) => monthLabel(String(label))}
                formatter={(v) => [`${v} feedback`, 'Masuk']}
              />
              <Line
                type="monotone"
                dataKey="count"
                name="Feedback"
                stroke="#257de0"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      ) : (
        <EmptyCard title="Tren feedback per bulan">
          Belum ada feedback tercatat pada 12 bulan terakhir.
        </EmptyCard>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {hasClicks ? (
          <Card title="Klik WhatsApp" subtitle="30 hari terakhir">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={stats.whatsapp_clicks_daily}
                margin={{ top: 16, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid stroke="#e7e7e7" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => String(v).slice(8, 10)}
                  tick={AXIS}
                  axisLine={{ stroke: '#c2c2c2' }}
                  tickLine={false}
                  interval={3}
                />
                <YAxis
                  tick={AXIS}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  formatter={(v) => [`${v} klik`, 'Klik WhatsApp']}
                  labelFormatter={(v) => {
                    const [y, m, d] = String(v).split('-')
                    return `${Number(d)} ${monthLabel(`${y}-${m}`)}`
                  }}
                />
                <Bar dataKey="count" fill="#f47230" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        ) : (
          <EmptyCard title="Klik WhatsApp · 30 hari terakhir">
            Belum ada klik WhatsApp tercatat. Angka bertambah begitu pengunjung
            menekan tombol WhatsApp.
          </EmptyCard>
        )}

        {hasClicks && sourceData.length > 0 ? (
          <Card title="Klik menurut sumber" subtitle="Semua waktu">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={sourceData}
                layout="vertical"
                margin={{ top: 8, right: 40, left: 8, bottom: 0 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={120}
                  tick={{ fontSize: 12, fill: '#666666' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(v) => [`${v} klik`, 'Klik']} />
                <Bar
                  dataKey="count"
                  fill="#257de0"
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                >
                  <LabelList
                    dataKey="count"
                    position="right"
                    fontSize={11}
                    fill="#666666"
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        ) : (
          <EmptyCard title="Klik menurut sumber">
            Sumber klik (kontak, dialog produk, bagikan ulasan) tampil setelah
            ada klik tercatat.
          </EmptyCard>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Produk paling diminati">
          {stats.top_product ? (
            <div>
              <p className="text-base font-semibold text-navy">
                {stats.top_product.name}
              </p>
              <p className="mt-1 text-sm text-ink-2">
                Menerima {num(stats.top_product.feedback_count)} feedback dari
                pelanggan — produk dengan umpan balik terbanyak saat ini.
              </p>
            </div>
          ) : (
            <p className="text-sm text-ink-2">
              Belum ada feedback terkait produk. Kirim tautan ulasan ke
              pelanggan untuk mulai mengumpulkan penilaian.
            </p>
          )}
        </Card>

        <Card title="Kualitas layanan">
          <div className="flex items-baseline gap-3">
            <p className="text-3xl font-bold text-navy tabular-nums">
              {ratingLabel(stats.average_rating)}
            </p>
            <p className="text-sm text-ink-2">rating rata-rata</p>
          </div>
          <p className="mt-2 text-sm text-ink-2">
            Dihitung dari {num(stats.total_feedback)} feedback pelanggan (skala
            1–5).
          </p>
        </Card>
      </div>
    </div>
  )
}
