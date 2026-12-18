import { useEffect, useMemo, useState } from 'react'
import { Link2, Pencil, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react'

import { Card } from '@/features/admin-dashboard/components/ui'
import ReviewLinkModal from '@/features/admin-dashboard/components/ReviewLinkModal'
import ReviewLinksCard from '@/features/admin-dashboard/components/ReviewLinksCard'
import {
  createProduct,
  deleteProduct,
  updateProduct,
  uploadProductImage,
} from '@/features/products/lib/api'
import { rupiah, shortDate } from '@/features/products/lib/format'
import { useProducts } from '@/features/products/lib/store'
import type {
  Product,
  ProductInput,
  ProductInputErrors,
} from '@/features/products/lib/types'
import { validateProductImageFile } from '@/features/products/lib/image-rules'
import {
  hasErrors,
  validateProductInput,
} from '@/features/products/lib/validate'
import { handleProductImageError, productImageRef } from '@/lib/image'

const INPUT =
  'w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-normal text-ink shadow-[0_1px_2px_rgba(12,45,87,0.04)] focus:border-brand focus:outline-none'
const ADMIN_SECRET_STORAGE_KEY = 'mmt-admin-secret-session'

interface FieldProps {
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: React.ReactNode
}

function Field({ label, hint, error, required, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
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
    </label>
  )
}

interface Notice {
  type: 'success' | 'error'
  text: string
}

export default function ProductManagementPage() {
  const { products, ready, error: loadError, refresh } = useProducts()

  const [adminSecret, setAdminSecret] = useState('')
  const [secretSaved, setSecretSaved] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [priceText, setPriceText] = useState('')
  const [category, setCategory] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [imageBusy, setImageBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<ProductInputErrors>({})
  const [notice, setNotice] = useState<Notice | null>(null)
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [magicLinkProduct, setMagicLinkProduct] = useState<Product | null>(null)

  useEffect(() => {
    const saved = window.sessionStorage.getItem(ADMIN_SECRET_STORAGE_KEY)
    if (saved) {
      setAdminSecret(saved)
      setSecretSaved(true)
    }
  }, [])

  const rows = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('id-ID')
    return products
      .filter(
        (product) =>
          !q ||
          product.name.toLocaleLowerCase('id-ID').includes(q) ||
          product.category.toLocaleLowerCase('id-ID').includes(q) ||
          String(product.id).includes(q),
      )
      .slice()
      .sort((a, b) => b.id - a.id)
  }, [products, query])

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products],
  )

  const parsedPrice =
    priceText.trim() === '' ? null : Number(priceText.replace(/\D/g, ''))

  function saveAdminSecret() {
    const value = adminSecret.trim()
    if (!value) {
      setNotice({
        type: 'error',
        text: 'Masukkan X-Admin-Secret terlebih dahulu.',
      })
      return
    }
    window.sessionStorage.setItem(ADMIN_SECRET_STORAGE_KEY, value)
    setAdminSecret(value)
    setSecretSaved(true)
    setNotice({
      type: 'success',
      text: 'Kunci admin disimpan sementara di sesi tab ini.',
    })
  }

  function clearAdminSecret() {
    window.sessionStorage.removeItem(ADMIN_SECRET_STORAGE_KEY)
    setAdminSecret('')
    setSecretSaved(false)
    setNotice({
      type: 'success',
      text: 'Kunci admin dihapus dari sesi browser.',
    })
  }

  function clearForm() {
    setEditingId(null)
    setName('')
    setDescription('')
    setPriceText('')
    setCategory('')
    setImageUrl('')
    setErrors({})
  }

  function beginEdit(product: Product) {
    setEditingId(product.id)
    setName(product.name)
    setDescription(product.description)
    setPriceText(product.price === null ? '' : String(product.price))
    setCategory(product.category)
    setImageUrl(product.image_url ?? '')
    setErrors({})
    setNotice({ type: 'success', text: `Mengubah produk ID ${product.id}.` })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function onPickImage(file: File | undefined) {
    if (!file) return
    const fileError = validateProductImageFile(file)
    if (fileError) {
      setNotice({ type: 'error', text: fileError })
      return
    }
    if (!adminSecret.trim()) {
      setNotice({
        type: 'error',
        text: 'Simpan X-Admin-Secret sebelum mengunggah foto.',
      })
      return
    }
    setImageBusy(true)
    setNotice(null)
    try {
      const uploadedUrl = await uploadProductImage(file, adminSecret.trim())
      setImageUrl(uploadedUrl)
      setErrors((prev) => ({ ...prev, image_url: undefined }))
      setNotice({
        type: 'success',
        text: 'Foto berhasil diunggah ke Supabase Storage.',
      })
    } catch (uploadError) {
      setNotice({
        type: 'error',
        text:
          uploadError instanceof Error
            ? uploadError.message
            : 'Foto gagal diunggah.',
      })
    } finally {
      setImageBusy(false)
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!adminSecret.trim()) {
      setNotice({
        type: 'error',
        text: 'Masukkan dan simpan X-Admin-Secret sebelum menyimpan produk.',
      })
      return
    }

    const input: ProductInput = {
      name: name.trim(),
      description: description.trim(),
      category: category.trim(),
      price: parsedPrice,
      image_url: imageUrl.trim() || null,
    }

    const validation = validateProductInput(input, {
      requireImage: editingId === null,
    })
    setErrors(validation)
    if (hasErrors(validation)) {
      setNotice({ type: 'error', text: 'Periksa kembali field yang ditandai.' })
      return
    }

    setSaving(true)
    setNotice(null)
    try {
      const saved =
        editingId === null
          ? await createProduct(input, adminSecret.trim())
          : await updateProduct(editingId, input, adminSecret.trim())
      await refresh()
      setNotice({
        type: 'success',
        text:
          editingId === null
            ? `“${saved.name}” berhasil ditambahkan ke PostgreSQL (ID ${saved.id}).`
            : `“${saved.name}” berhasil diperbarui di PostgreSQL.`,
      })
      clearForm()
    } catch (saveError) {
      setNotice({
        type: 'error',
        text:
          saveError instanceof Error
            ? saveError.message
            : 'Produk gagal disimpan.',
      })
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(product: Product) {
    if (!adminSecret.trim()) {
      setNotice({
        type: 'error',
        text: 'Masukkan X-Admin-Secret untuk menghapus produk.',
      })
      return
    }
    const confirmed = window.confirm(
      `Hapus “${product.name}” (ID ${product.id}) secara permanen? Relasi rekomendasi dan event produk terkait juga akan terhapus otomatis.`,
    )
    if (!confirmed) return

    try {
      await deleteProduct(product.id, adminSecret.trim())
      if (editingId === product.id) clearForm()
      await refresh()
      setNotice({
        type: 'success',
        text: `Produk ID ${product.id} berhasil dihapus.`,
      })
    } catch (deleteError) {
      setNotice({
        type: 'error',
        text:
          deleteError instanceof Error
            ? deleteError.message
            : 'Produk gagal dihapus.',
      })
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-lg font-bold text-navy">Kelola produk katalog</h2>
        <div className="flex items-center gap-3 text-sm text-ink-2">
          <span>{ready ? products.length : '—'} produk tersimpan</span>
          <button
            type="button"
            onClick={() =>
              void refresh().catch((refreshError: unknown) =>
                setNotice({
                  type: 'error',
                  text:
                    refreshError instanceof Error
                      ? refreshError.message
                      : 'Gagal memuat ulang produk.',
                }),
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 font-semibold text-ink-2 transition hover:bg-page"
          >
            <RefreshCw size={14} /> Muat ulang
          </button>
        </div>
      </div>

      <Card title="Autentikasi admin">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            className={INPUT}
            type="password"
            autoComplete="off"
            value={adminSecret}
            onChange={(event) => {
              setAdminSecret(event.target.value)
              setSecretSaved(false)
            }}
            placeholder="Masukkan nilai FEEDBACK_ADMIN_SECRET"
            aria-label="X-Admin-Secret"
          />
          <button
            type="button"
            onClick={saveAdminSecret}
            className="rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-2"
          >
            Simpan kunci
          </button>
          {secretSaved && (
            <button
              type="button"
              onClick={clearAdminSecret}
              className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink-2 transition hover:bg-page"
            >
              Hapus kunci
            </button>
          )}
        </div>
      </Card>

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

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-critical/30 bg-critical/5 p-4 text-sm text-critical"
        >
          Gagal memuat produk dari backend: {loadError.message}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card
          title={
            editingId === null ? 'Tambah produk' : `Edit produk ID ${editingId}`
          }
          action={
            editingId !== null ? (
              <button
                type="button"
                onClick={clearForm}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-ink-2 hover:bg-page"
              >
                <X size={13} /> Batal edit
              </button>
            ) : undefined
          }
        >
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Nama produk" required error={errors.name}>
              <input
                className={INPUT}
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
                placeholder="Contoh: AUTO DRAIN VALVE FILTER"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Kategori" required error={errors.category}>
                <input
                  className={INPUT}
                  list="product-categories"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  placeholder="Pilih atau ketik kategori"
                />
                <datalist id="product-categories">
                  {categories.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </Field>
              <Field
                label="Harga (Rupiah)"
                error={errors.price}
                hint="Kosongkan bila harga berdasarkan penawaran."
              >
                <input
                  className={INPUT}
                  inputMode="numeric"
                  value={priceText}
                  onChange={(event) =>
                    setPriceText(event.target.value.replace(/\D/g, ''))
                  }
                  placeholder="Contoh: 1250000"
                />
              </Field>
            </div>

            <Field label="Deskripsi" required error={errors.description}>
              <textarea
                className={`${INPUT} min-h-28 resize-y`}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={3000}
                placeholder="Jelaskan fungsi dan informasi produk."
              />
            </Field>

            <Field
              label="Foto produk"
              required={editingId === null}
              error={errors.image_url}
              hint="JPG/PNG/WebP maks. 5 MB, atau URL gambar (.jpg/.png/.webp)."
            >
              <div className="flex flex-wrap items-center gap-3">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="Pratinjau foto produk"
                    onError={handleProductImageError}
                    ref={productImageRef}
                    className="h-20 w-20 rounded-xl border border-line object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-line text-xs text-ink-2">
                    Tanpa foto
                  </div>
                )}
                <label
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-ink transition hover:bg-page ${imageBusy ? 'opacity-60' : ''}`}
                >
                  <Upload size={15} />{' '}
                  {imageBusy ? 'Mengunggah…' : 'Unggah foto'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={imageBusy}
                    onChange={(event) => {
                      void onPickImage(event.target.files?.[0])
                      event.target.value = ''
                    }}
                  />
                </label>
                <input
                  className={`${INPUT} min-w-[220px] flex-1`}
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  placeholder="https://.../foto-produk.jpg"
                />
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="rounded-xl border border-line px-3 py-2 text-sm text-ink-2 transition hover:bg-page"
                  >
                    Hapus foto
                  </button>
                )}
              </div>
            </Field>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button
                type="submit"
                disabled={saving || imageBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-2 disabled:opacity-60"
              >
                {editingId === null ? <Plus size={15} /> : <Pencil size={15} />}
                {saving
                  ? 'Menyimpan…'
                  : editingId === null
                    ? 'Tambah produk'
                    : 'Simpan perubahan'}
              </button>
              <button
                type="button"
                onClick={clearForm}
                className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink-2 transition hover:bg-page"
              >
                Kosongkan form
              </button>
            </div>
          </form>
        </Card>

        <Card title="Pratinjau kartu katalog">
          <div className="rounded-2xl border border-line bg-white p-4">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt=""
                onError={handleProductImageError}
                ref={productImageRef}
                className="mb-3 h-36 w-full rounded-xl object-contain"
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
              {parsedPrice === null
                ? 'Hubungi untuk harga'
                : Number.isSafeInteger(parsedPrice)
                  ? rupiah(parsedPrice)
                  : 'Harga tidak valid'}
            </p>
            <p className="mt-2 line-clamp-4 text-[13px] leading-5 text-ink-2">
              {description.trim() || 'Deskripsi produk tampil di sini.'}
            </p>
          </div>
        </Card>
      </div>

      <Card
        title="Daftar produk"
        action={
          <input
            className={`${INPUT} w-56`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama, kategori, atau ID"
            aria-label="Cari produk"
          />
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-ink-2">
                <th className="py-2 pr-3 font-semibold">Foto</th>
                <th className="py-2 pr-3 font-semibold">Produk</th>
                <th className="py-2 pr-3 font-semibold">Kategori</th>
                <th className="py-2 pr-3 text-right font-semibold">Harga</th>
                <th className="py-2 pr-3 font-semibold">Diperbarui</th>
                <th className="py-2 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {rows.map((product) => (
                <tr key={product.id} className="align-middle">
                  <td className="py-2.5 pr-3">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt=""
                        onError={handleProductImageError}
                        ref={productImageRef}
                        className="h-11 w-11 rounded-lg border border-line object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-soft text-sm font-bold text-brand">
                        {product.name.charAt(0)}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-ink">{product.name}</p>
                    <p className="text-xs text-ink-2">ID {product.id}</p>
                  </td>
                  <td className="py-2.5 pr-3 text-ink-2">{product.category}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-ink">
                    {product.price === null ? '—' : rupiah(product.price)}
                  </td>
                  <td className="py-2.5 pr-3 text-ink-2">
                    {shortDate(product.updated_at)}
                  </td>
                  <td className="py-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => beginEdit(product)}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-ink-2 transition hover:bg-page"
                        title={`Edit ${product.name}`}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setMagicLinkProduct(product)}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand-soft"
                        title={`Buat magic link review untuk ${product.name}`}
                      >
                        <Link2 size={13} /> Magic Link
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDelete(product)}
                        className="inline-flex items-center gap-1 rounded-lg border border-critical/30 px-2.5 py-1.5 text-xs font-semibold text-critical transition hover:bg-critical/5"
                        title={`Hapus ${product.name}`}
                      >
                        <Trash2 size={13} /> Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-ink-2">
                    {ready
                      ? 'Tidak ada produk untuk pencarian ini.'
                      : 'Memuat produk dari PostgreSQL…'}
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
