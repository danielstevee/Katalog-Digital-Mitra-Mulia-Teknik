import { useMemo, useState } from 'react'
import {
  Filter,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react'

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
  'w-full border border-line bg-white px-3 py-2.5 text-sm font-normal text-[var(--sea-ink)] focus:border-[var(--brand-blue)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)]'

const ACTION_BTN =
  'inline-flex items-center justify-center gap-1 border px-3 py-1.5 text-xs font-semibold transition'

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
      <span className="text-[13px] font-medium text-[var(--sea-ink-soft)]">
        {label}
        {required && <span className="text-critical"> *</span>}
      </span>
      {children}
      {error ? (
        <span className="text-xs font-normal text-critical">{error}</span>
      ) : hint ? (
        <span className="text-xs font-normal text-[var(--sea-ink-soft)]">{hint}</span>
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
  const [activeCategory, setActiveCategory] = useState('all')
  const [filterOpen, setFilterOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [magicLinkProduct, setMagicLinkProduct] = useState<Product | null>(null)

  const rows = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('id-ID')
    return products
      .filter(
        (product) =>
          (activeCategory === 'all' || product.category === activeCategory) &&
          (!q ||
            product.name.toLocaleLowerCase('id-ID').includes(q) ||
            product.category.toLocaleLowerCase('id-ID').includes(q) ||
            String(product.id).includes(q)),
      )
      .slice()
      .sort((a, b) => b.id - a.id)
  }, [products, query, activeCategory])

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products],
  )

  const parsedPrice =
    priceText.trim() === '' ? null : Number(priceText.replace(/\D/g, ''))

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
    setImageBusy(true)
    setNotice(null)
    try {
      const uploadedUrl = await uploadProductImage(file)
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
          ? await createProduct(input)
          : await updateProduct(editingId, input)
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
    const confirmed = window.confirm(
      `Hapus “${product.name}” (ID ${product.id}) secara permanen? Relasi rekomendasi dan event produk terkait juga akan terhapus otomatis.`,
    )
    if (!confirmed) return

    try {
      await deleteProduct(product.id)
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
        <h2 className="text-base font-semibold text-[var(--sea-ink)]">Kelola produk katalog</h2>
        <div className="flex items-center gap-3 text-sm text-[var(--sea-ink-soft)]">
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
            className="inline-flex items-center gap-1.5 border border-line px-3 py-1.5 font-semibold text-[var(--sea-ink-soft)] transition hover:bg-[var(--line)]"
          >
            <RefreshCw size={14} /> Muat ulang
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={` border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-good/40 bg-good/5 text-[var(--sea-ink)]'
              : 'border-critical/40 bg-critical/5 text-[var(--sea-ink)]'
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
          className=" border border-critical/30 bg-critical/5 p-4 text-sm text-critical"
        >
          Gagal memuat produk dari backend: {loadError.message}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card
          blueHeader
          title={
            editingId === null ? 'Tambah produk' : `Edit produk ID ${editingId}`
          }
          action={
            editingId !== null ? (
              <button
                type="button"
                onClick={clearForm}
                className="inline-flex items-center gap-1 border border-white/40 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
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
                    className="h-20 w-20 border border-line object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center border border-dashed border-line text-xs text-[var(--sea-ink-soft)]">
                    Tanpa foto
                  </div>
                )}
                <label
                  className={`inline-flex cursor-pointer items-center gap-2 border border-line bg-white px-3 py-2 text-sm font-semibold text-[var(--sea-ink)] transition hover:bg-[var(--line)] ${imageBusy ? 'opacity-60' : ''}`}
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
                    className=" border border-line px-3 py-2 text-sm text-[var(--sea-ink-soft)] transition hover:bg-[var(--line)]"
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
                className="btn-sweep inline-flex items-center gap-2 bg-[var(--brand-blue)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-blue-hover)] disabled:opacity-60"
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
                className=" border border-line px-4 py-2.5 text-sm font-semibold text-[var(--sea-ink-soft)] transition hover:bg-[var(--line)]"
              >
                Kosongkan form
              </button>
            </div>
          </form>
        </Card>

        <Card blueHeader title="Pratinjau kartu katalog">
          <div className=" border border-line bg-white p-4">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt=""
                onError={handleProductImageError}
                ref={productImageRef}
                className="mb-3 h-36 w-full object-contain"
              />
            ) : (
              <div className="mb-3 flex h-36 w-full items-center justify-center bg-[var(--link-bg-hover)] text-3xl font-bold text-[var(--brand-blue)]">
                {(name.trim().charAt(0) || '?').toUpperCase()}
              </div>
            )}
            <p className="text-xs font-medium text-[var(--sea-ink-soft)]">
              {category.trim() || 'Tanpa kategori'}
            </p>
            <h4 className="mt-1 line-clamp-2 text-base font-bold text-[var(--sea-ink)]">
              {name.trim() || 'Nama produk'}
            </h4>
            <p className="mt-1 text-sm font-semibold text-[var(--brand-blue)]">
              {parsedPrice === null
                ? 'Hubungi untuk harga'
                : Number.isSafeInteger(parsedPrice)
                  ? rupiah(parsedPrice)
                  : 'Harga tidak valid'}
            </p>
            <p className="mt-2 line-clamp-4 text-[13px] leading-5 text-[var(--sea-ink-soft)]">
              {description.trim() || 'Deskripsi produk tampil di sini.'}
            </p>
          </div>
        </Card>
      </div>

      <Card blueHeader title="Daftar produk">
        <div className="mb-4 flex items-center gap-2">
          <input
            className={`${INPUT} min-w-0 flex-1`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama, kategori, atau ID"
            aria-label="Cari produk"
          />
          <div className="relative shrink-0">
            {filterOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setFilterOpen(false)}
                  aria-hidden="true"
                />
                <div
                  className="absolute right-0 top-full z-20 mt-1 max-h-64 w-56 overflow-y-auto border border-line bg-white shadow-lg"
                  role="menu"
                  aria-label="Pilih kategori"
                >
                  {['all', ...categories].map((item) => {
                    const isActive = activeCategory === item
                    return (
                      <button
                        key={item}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        onClick={() => {
                          setActiveCategory(item)
                          setFilterOpen(false)
                        }}
                        className={`block w-full px-3 py-2 text-left text-sm transition-colors ${
                          isActive
                            ? 'bg-[var(--brand-blue)] font-semibold text-white'
                            : 'text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]'
                        }`}
                      >
                        {item === 'all' ? 'Semua' : item}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() => setFilterOpen((open) => !open)}
              aria-expanded={filterOpen}
              aria-haspopup="menu"
              aria-label={
                activeCategory === 'all'
                  ? 'Filter kategori'
                  : `Filter kategori: ${activeCategory}`
              }
              title="Filter kategori"
              className={`inline-flex h-[42px] items-center gap-1.5 border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-blue)] ${
                activeCategory === 'all'
                  ? 'border-line bg-white text-[var(--sea-ink-soft)] hover:bg-[var(--line)]'
                  : 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white'
              }`}
            >
              <Filter size={16} aria-hidden="true" />
              {activeCategory !== 'all' && (
                <span className="max-w-[120px] truncate">
                  {activeCategory}
                </span>
              )}
            </button>
          </div>
        </div>
        <div className="max-h-[560px] overflow-auto">
          <table className="w-full min-w-[780px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-white">
              <tr className="border-b border-line text-left text-[13px] text-[var(--sea-ink-soft)]">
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
                        className="h-11 w-11 border border-line object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center bg-[var(--link-bg-hover)] text-sm font-bold text-[var(--brand-blue)]">
                        {product.name.charAt(0)}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-[var(--sea-ink)]">{product.name}</p>
                    <p className="text-xs text-[var(--sea-ink-soft)]">ID {product.id}</p>
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--sea-ink-soft)]">{product.category}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-[var(--sea-ink)]">
                    {product.price === null ? '—' : rupiah(product.price)}
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--sea-ink-soft)]">
                    {shortDate(product.updated_at)}
                  </td>
                  <td className="py-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => beginEdit(product)}
                        className={`${ACTION_BTN} border-line text-[var(--sea-ink-soft)] hover:bg-[var(--line)]`}
                        title={`Edit ${product.name}`}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setMagicLinkProduct(product)}
                        className={`${ACTION_BTN} border-line text-[var(--brand-blue)] hover:bg-[var(--link-bg-hover)]`}
                        title={`Buat magic link review untuk ${product.name}`}
                      >
                        <Link2 size={13} /> Magic Link
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDelete(product)}
                        className={`${ACTION_BTN} border-critical/40 text-critical hover:bg-critical/5`}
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
                  <td colSpan={6} className="py-8 text-center text-[var(--sea-ink-soft)]">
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
