import { useMemo, useState } from 'react'

import { Link2 } from 'lucide-react'

import { Badge, Card, Select } from '@/features/admin-dashboard/components/ui'
import ReviewLinkModal from '@/features/admin-dashboard/components/ReviewLinkModal'
import ReviewLinksCard from '@/features/admin-dashboard/components/ReviewLinksCard'
import { rupiah, shortDate } from '@/features/products/lib/format'
import { fileToDataUrl } from '@/features/products/lib/image'
import {
  addProduct,
  resetProducts,
  useProducts,
} from '@/features/products/lib/store'
import type {
  Product,
  ProductInput,
  ProductInputErrors,
  ProductStatus,
} from '@/features/products/lib/types'
import { hasErrors, validateProductInput } from '@/features/products/lib/validate'

const INPUT =
  'w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-normal text-ink shadow-[0_1px_2px_rgba(12,45,87,0.04)] focus:border-brand focus:outline-none'
const INPUT_ERROR = `${INPUT} border-critical`

interface FieldProps {
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: React.ReactNode
}

function Field({ label, hint, error, required, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink-2">
        {label}
        {required && <span className="text-critical"> *</span>}
      </span>
      {children}
      {error ? (
        <span className="text-xs font-normal text-critical">{error}</span>
      ) : hint ? (
        <span className="text-xs font-normal text-ink-2">{hint}</span>
      ) : null}
    </div>
  )
}

interface SpecRow {
  key: string
  value: string
}

interface Notice {
  type: 'success' | 'error'
  text: string
}

export default function ProductManagementPage() {
  const { products, ready } = useProducts()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [priceText, setPriceText] = useState('')
  const [category, setCategory] = useState('')
  const [specs, setSpecs] = useState<SpecRow[]>([])
  const [compatibility, setCompatibility] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [imageBusy, setImageBusy] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [status, setStatus] = useState<ProductStatus>('draft')
  const [errors, setErrors] = useState<ProductInputErrors>({})
  const [notice, setNotice] = useState<Notice | null>(null)

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [magicLinkProduct, setMagicLinkProduct] = useState<Product | null>(null)

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category))].sort(),
    [products],
  )

  const price = Number(priceText.replace(/\D/g, ''))

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products
      .filter((p) => statusFilter === 'all' || p.status === statusFilter)
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q),
      )
      .slice()
      .reverse()
  }, [products, query, statusFilter])

  const publishedCount = products.filter((p) => p.status === 'published').length

  async function onPickImage(file: File | undefined) {
    if (!file) return
    setImageBusy(true)
    setImageError(null)
    try {
      setImageUrl(await fileToDataUrl(file))
    } catch (error) {
      setImageError(
        error instanceof Error ? error.message : 'Foto gagal diproses.',
      )
    } finally {
      setImageBusy(false)
    }
  }

  function clearForm() {
    setName('')
    setDescription('')
    setPriceText('')
    setSpecs([])
    setCompatibility('')
    setImageUrl('')
    setImageError(null)
    setErrors({})
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()

    const input: ProductInput = {
      name: name.trim(),
      description: description.trim(),
      price: Number.isFinite(price) ? price : Number.NaN,
      category: category.trim(),
      specifications: Object.fromEntries(
        specs
          .filter((row) => row.key.trim() && row.value.trim())
          .map((row) => [row.key.trim(), row.value.trim()]),
      ),
      compatibility: compatibility
        .split(/[\n,]/)
        .map((item) => item.trim())
        .filter(Boolean),
      image_url: imageUrl || null,
      status,
    }

    const validation = validateProductInput(input)
    setErrors(validation)
    if (hasErrors(validation)) {
      setNotice({
        type: 'error',
        text: 'Lengkapi dulu field yang ditandai merah.',
      })
      return
    }

    try {
      const created = addProduct(input)
      setNotice({
        type: 'success',
        text:
          created.status === 'published'
            ? `“${created.name}” ditambahkan dan langsung tampil di etalase /products.`
            : `“${created.name}” disimpan sebagai draft (belum tampil di etalase).`,
      })
      clearForm()
      // Kategori dan status terakhir dipertahankan untuk entri berikutnya.
      setCategory(input.category)
      setStatus(input.status)
    } catch (error) {
      setNotice({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Produk gagal disimpan ke browser.',
      })
    }
  }

  function onResetDemo() {
    if (
      !window.confirm(
        'Hapus semua produk buatan admin dan kembali ke data awal?',
      )
    )
      return
    resetProducts()
    setNotice({
      type: 'success',
      text: 'Data demo dikembalikan ke kondisi awal.',
    })
    setQuery('')
    setStatusFilter('all')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-navy">Kelola produk etalase</h2>
          <p className="text-sm text-ink-2">
            Produk baru langsung muncul di halaman publik{' '}
            <code className="rounded bg-brand-soft px-1 py-0.5 text-xs">
              /products
            </code>{' '}
            jika statusnya published
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm text-ink-2">
          <span>
            {ready ? products.length : '—'} produk · {publishedCount} tayang
          </span>
          <button
            type="button"
            onClick={onResetDemo}
            className="rounded-lg border border-line px-3 py-1.5 font-semibold text-ink-2 transition hover:bg-page"
          >
            Reset data demo
          </button>
        </div>
      </div>

      <div
        role="note"
        className="rounded-2xl border border-warning/40 bg-[#fff8e6] px-4 py-3 text-[13px] text-ink"
      >
        <b>Data demo (front-end only).</b> Produk disimpan di localStorage
        browser ini, bukan di server, sehingga hanya terlihat di perangkat ini.
        Endpoint backend sudah didefinisikan di <code>API_CONTRACT.md</code>{' '}
        v1.3 (POST /api/v1/products).
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-good/40 bg-good/5 text-ink'
              : 'border-critical/40 bg-critical/5 text-ink'
          }`}
        >
          <b
            className={
              notice.type === 'success' ? 'text-good' : 'text-critical'
            }
          >
            {notice.type === 'success' ? 'Berhasil. ' : 'Gagal. '}
          </b>
          {notice.text}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="Tambah produk" subtitle="Field bertanda * wajib diisi">
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Nama produk" required error={errors.name}>
              <input
                className={errors.name ? INPUT_ERROR : INPUT}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="mis. Kompresor Angin 5 HP"
                maxLength={140}
              />
            </Field>

            <Field label="Deskripsi" required error={errors.description}>
              <textarea
                className={`${errors.description ? INPUT_ERROR : INPUT} min-h-28 resize-y`}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan fungsi, kondisi, dan keunggulan produk."
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Harga (Rp)"
                required
                error={errors.price}
                hint={
                  Number.isFinite(price)
                    ? `Terisi ${rupiah(price)}`
                    : 'Bilangan bulat, minimal 0'
                }
              >
                <input
                  className={errors.price ? INPUT_ERROR : INPUT}
                  value={priceText}
                  onChange={(e) => setPriceText(e.target.value)}
                  inputMode="numeric"
                  placeholder="mis. 2500000"
                />
              </Field>

              <Field label="Kategori" required error={errors.category}>
                <input
                  className={errors.category ? INPUT_ERROR : INPUT}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="mis. Penjualan Unit"
                  list="product-categories"
                />
                <datalist id="product-categories">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
            </div>

            <Field
              label="Spesifikasi"
              hint="Kosongkan jika tidak ada. Contoh: Merek, Daya, Kapasitas."
            >
              <div className="space-y-2">
                {specs.map((row, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      className={`${INPUT} sm:w-40`}
                      value={row.key}
                      placeholder="Nama spesifikasi"
                      onChange={(e) =>
                        setSpecs((prev) =>
                          prev.map((r, i) =>
                            i === index ? { ...r, key: e.target.value } : r,
                          ),
                        )
                      }
                    />
                    <input
                      className={INPUT}
                      value={row.value}
                      placeholder="Nilai"
                      onChange={(e) =>
                        setSpecs((prev) =>
                          prev.map((r, i) =>
                            i === index ? { ...r, value: e.target.value } : r,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      aria-label="Hapus baris spesifikasi"
                      className="shrink-0 rounded-xl border border-line px-3 text-sm text-ink-2 transition hover:bg-page"
                      onClick={() =>
                        setSpecs((prev) => prev.filter((_, i) => i !== index))
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="rounded-xl border border-dashed border-line px-3 py-2 text-[13px] font-semibold text-brand transition hover:bg-brand-soft"
                  onClick={() =>
                    setSpecs((prev) => [...prev, { key: '', value: '' }])
                  }
                >
                  + Tambah spesifikasi
                </button>
              </div>
            </Field>

            <Field
              label="Kompatibilitas"
              hint="Satu nama produk per baris atau dipisah koma."
            >
              <textarea
                className={`${INPUT} min-h-20 resize-y`}
                value={compatibility}
                onChange={(e) => setCompatibility(e.target.value)}
                placeholder={'Filter Udara\nOli 10W-30'}
              />
            </Field>

            <Field
              label="Foto produk"
              error={imageError ?? errors.image_url ?? undefined}
              hint="JPG/PNG/WebP, maksimal 5 MB. Foto dipadatkan otomatis; versi produksi memakai Supabase Storage."
            >
              <div className="flex flex-wrap items-center gap-3">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="Pratinjau foto produk"
                    className="h-20 w-20 rounded-xl border border-line object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-line text-xs text-ink-2">
                    Tanpa foto
                  </div>
                )}
                <label className="cursor-pointer rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-ink shadow-[0_1px_2px_rgba(12,45,87,0.04)] transition hover:bg-page">
                  {imageBusy ? 'Memproses…' : 'Pilih file'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={imageBusy}
                    onChange={(e) => {
                      void onPickImage(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </label>
                <input
                  className={`${INPUT} max-w-72 flex-1`}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="atau tempel URL foto"
                />
                {imageUrl && (
                  <button
                    type="button"
                    className="rounded-xl border border-line px-3 py-2 text-sm text-ink-2 transition hover:bg-page"
                    onClick={() => setImageUrl('')}
                  >
                    Hapus foto
                  </button>
                )}
              </div>
            </Field>

            <Field label="Status tayang" required>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    {
                      value: 'draft',
                      label: 'Draft',
                      hint: 'tersimpan, belum tampil',
                    },
                    {
                      value: 'published',
                      label: 'Published',
                      hint: 'langsung di etalase',
                    },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setStatus(option.value)}
                    aria-pressed={status === option.value}
                    className={`rounded-xl border px-4 py-2 text-left text-sm transition ${
                      status === option.value
                        ? 'border-brand bg-brand-soft text-navy'
                        : 'border-line bg-white text-ink-2 hover:bg-page'
                    }`}
                  >
                    <b className="block font-semibold">{option.label}</b>
                    <span className="text-xs font-normal">{option.hint}</span>
                  </button>
                ))}
              </div>
            </Field>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button
                type="submit"
                disabled={imageBusy}
                className="rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-2 disabled:opacity-60"
              >
                Simpan produk
              </button>
              <button
                type="button"
                onClick={() => {
                  clearForm()
                  setNotice(null)
                }}
                className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink-2 transition hover:bg-page"
              >
                Kosongkan form
              </button>
            </div>
          </form>
        </Card>

        <Card title="Pratinjau kartu etalase" subtitle="Tampilan di /products">
          <div className="rounded-2xl border border-line bg-white p-4">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt=""
                className="mb-3 h-36 w-full rounded-xl object-cover"
              />
            ) : (
              <div className="mb-3 flex h-36 w-full items-center justify-center rounded-xl bg-brand-soft text-3xl font-bold text-brand">
                {(name.trim().charAt(0) || '?').toUpperCase()}
              </div>
            )}
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
              {category.trim() || 'Tanpa kategori'}
            </p>
            <h4 className="mt-1 line-clamp-2 text-base font-bold text-ink">
              {name.trim() || 'Nama produk'}
            </h4>
            <p className="mt-1 text-sm font-semibold text-brand">
              {Number.isFinite(price) && price > 0 ? rupiah(price) : 'Harga —'}
            </p>
            <p className="mt-2 line-clamp-3 text-[13px] leading-5 text-ink-2">
              {description.trim() || 'Deskripsi produk tampil di sini.'}
            </p>
            <span
              className={`mt-3 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                status === 'published'
                  ? 'bg-good/10 text-good'
                  : 'bg-line text-ink-2'
              }`}
            >
              {status === 'published' ? 'Published' : 'Draft'}
            </span>
          </div>
        </Card>
      </div>

      <Card
        title="Daftar produk"
        subtitle={`${rows.length} produk${rows.length !== products.length ? ` dari ${products.length}` : ''}`}
        action={
          <div className="flex flex-wrap items-end gap-3">
            <input
              className={`${INPUT} w-44`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama/kategori"
              aria-label="Cari produk"
            />
            <div className="w-40">
              <Select
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'all', label: 'Semua status' },
                  { value: 'published', label: 'Published' },
                  { value: 'draft', label: 'Draft' },
                ]}
              />
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-ink-2">
                <th className="py-2 pr-3 font-semibold">Foto</th>
                <th className="py-2 pr-3 font-semibold">Produk</th>
                <th className="py-2 pr-3 font-semibold">Kategori</th>
                <th className="py-2 pr-3 text-right font-semibold">Harga</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold">Dibuat</th>
                <th className="py-2 font-semibold">Magic link</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((product) => (
                <tr
                  key={product.id}
                  className="border-b border-line/70 align-middle"
                >
                  <td className="py-2.5 pr-3">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt=""
                        className="h-10 w-10 rounded-lg border border-line object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-sm font-bold text-brand">
                        {(product.name.charAt(0) || '?').toUpperCase()}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-ink">{product.name}</p>
                    <p className="text-xs text-ink-2">ID {product.id}</p>
                  </td>
                  <td className="py-2.5 pr-3 text-ink-2">{product.category}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-ink">
                    {rupiah(product.price)}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge
                      className={
                        product.status === 'published'
                          ? 'bg-good/10 text-good'
                          : 'bg-line text-ink-2'
                      }
                    >
                      {product.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-ink-2">
                    {shortDate(product.created_at)}
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => setMagicLinkProduct(product)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand-soft"
                      title={`Buat magic link review untuk ${product.name}`}
                    >
                      <Link2 size={13} aria-hidden="true" />
                      Magic Link
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-ink-2">
                    Tidak ada produk untuk filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ReviewLinksCard />

      {magicLinkProduct && (
        <ReviewLinkModal
          product={magicLinkProduct}
          onClose={() => setMagicLinkProduct(null)}
        />
      )}
    </div>
  )
}
