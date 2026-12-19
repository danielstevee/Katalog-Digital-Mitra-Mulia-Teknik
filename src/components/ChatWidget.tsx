import { Fragment, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { Bot, ImagePlus, MessageCircle, RotateCcw, Send, X } from 'lucide-react'

import { prepareChatImage, validateChatImageFile } from '@/lib/chat-image'
import { buildWhatsAppUrl } from '@/lib/whatsapp'

type ChatRole = 'user' | 'assistant'

interface ChatSource {
  product_id: string
  db_id?: number | null
  nama: string
  brand?: string
  part_type?: string
  needs_confirmation?: boolean
}

interface ChatMessage {
  id: number
  role: ChatRole
  text: string
  intent?: string
  sources?: ChatSource[]
  escalateToWa?: boolean
  whatsappUrl?: string
  isError?: boolean
  imagePreviewUrl?: string
  historyText?: string
  showWaButton?: boolean
  waCtaLabel?: string
}

interface ChatApiResponse {
  success: boolean
  message?: string
  data?: {
    intent?: string
    reply?: string
    escalate_to_wa?: boolean
    whatsapp_url?: string
    sources?: ChatSource[]
    extracted_info?: { summary?: string | null }
    show_wa_button?: boolean
    wa_cta_label?: string | null
  }
}

const FALLBACK_WHATSAPP_URL = buildWhatsAppUrl('')
const QUICK_PROMPTS = [
  'Cari oil filter Atlas Copco',
  'Layanan servis kompresor',
  'Cara pemesanan sparepart',
]
const MAX_TEXTAREA_HEIGHT = 112

const GREETING: ChatMessage = {
  id: 0,
  role: 'assistant',
  text: 'Halo! Saya asisten virtual Mitra Mulia Teknik. Ada yang bisa kami bantu terkait produk atau layanan kami?',
}

function renderFormattedText(text: string) {
  return text.split('\n').map((line, lineIndex) => (
    <Fragment key={`line-${lineIndex}`}>
      {lineIndex > 0 && <br />}
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={`bold-${lineIndex}-${partIndex}`}>
              {part.slice(2, -2)}
            </strong>
          )
        }
        return (
          <Fragment key={`text-${lineIndex}-${partIndex}`}>{part}</Fragment>
        )
      })}
    </Fragment>
  ))
}

function ProductCard({
  source,
  onNavigate,
}: {
  source: ChatSource
  onNavigate: () => void
}) {
  const content = (
    <>
      <span className="block text-xs font-semibold leading-5">
        {source.nama}
      </span>
      {(source.brand || source.part_type) && (
        <span className="mt-0.5 block text-[11px] leading-4 opacity-75">
          {[source.brand, source.part_type].filter(Boolean).join(' · ')}
        </span>
      )}
      {source.needs_confirmation && (
        <span className="mt-1.5 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-900">
          Perlu konfirmasi tipe
        </span>
      )}
    </>
  )
  const cardClassName =
    'block rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-[var(--sea-ink)] transition-colors hover:border-[var(--brand-blue)] hover:bg-blue-50'
  const validId = Number.isInteger(source.db_id) && Number(source.db_id) > 0

  if (!validId) {
    return <div className={cardClassName}>{content}</div>
  }

  return (
    <Link
      to="/products/$id"
      params={{ id: String(source.db_id) }}
      onClick={onNavigate}
      className={cardClassName}
    >
      {content}
    </Link>
  )
}

export default function ChatWidget() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [pendingImage, setPendingImage] = useState<{
    file: File
    previewUrl: string
  } | null>(null)
  const [attachmentError, setAttachmentError] = useState('')

  const nextIdRef = useRef(1)
  const pendingRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  const mountedRef = useRef(false)
  const messagesRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const objectUrlsRef = useRef(new Set<string>())

  const hiddenOnAdmin = pathname === '/admin' || pathname.startsWith('/admin/')
  const hasUserMessage = messages.some((message) => message.role === 'user')

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      abortControllerRef.current?.abort()
      for (const url of objectUrlsRef.current) URL.revokeObjectURL(url)
      objectUrlsRef.current.clear()
    }
  }, [])

  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  useEffect(() => {
    if (!open) return

    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open])

  useEffect(() => {
    const container = messagesRef.current
    if (container) container.scrollTop = container.scrollHeight
  }, [messages, isTyping, open])

  if (hiddenOnAdmin) return null

  const canSend =
    (input.trim().length > 0 || pendingImage !== null) &&
    input.trim().length <= (pendingImage ? 500 : 1000) &&
    !isTyping

  function releaseObjectUrl(url: string) {
    if (!objectUrlsRef.current.delete(url)) return
    URL.revokeObjectURL(url)
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      validateChatImageFile(file)
      if (pendingImage) releaseObjectUrl(pendingImage.previewUrl)
      const previewUrl = URL.createObjectURL(file)
      objectUrlsRef.current.add(previewUrl)
      setPendingImage({ file, previewUrl })
      setAttachmentError('')
    } catch (error) {
      setAttachmentError(
        error instanceof Error ? error.message : 'Foto tidak dapat digunakan.',
      )
    }
  }

  function removePendingImage() {
    if (pendingImage) releaseObjectUrl(pendingImage.previewUrl)
    setPendingImage(null)
    setAttachmentError('')
  }

  function resizeTextarea(el: HTMLTextAreaElement) {
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`
  }

  async function sendMessage(messageOverride?: string) {
    const text = (messageOverride ?? input).trim()
    const attachment = pendingImage
    const maxMessageLength = attachment ? 500 : 1000
    if (
      (!text && !attachment) ||
      text.length > maxMessageLength ||
      pendingRef.current
    )
      return

    const history = messages
      .filter(
        (message) =>
          !message.isError &&
          !(message.id === GREETING.id && message.role === 'assistant'),
      )
      .slice(-6)
      .map((message) => ({
        role: message.role,
        content: message.historyText ?? message.text,
      }))

    pendingRef.current = true
    const controller = new AbortController()
    abortControllerRef.current = controller
    const userMessageId = nextIdRef.current++
    setMessages((current) => [
      ...current,
      {
        id: userMessageId,
        role: 'user',
        text: text || 'Foto pelat identitas / sparepart',
        imagePreviewUrl: attachment?.previewUrl,
        historyText: text || undefined,
      },
    ])
    setInput('')
    setAttachmentError('')
    if (attachment) {
      setPendingImage(null)
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
    if (inputRef.current) inputRef.current.style.height = 'auto'
    setIsTyping(true)

    try {
      let response: Response
      if (attachment) {
        const compressedImage = await prepareChatImage(attachment.file)
        const form = new FormData()
        form.set('image', compressedImage, compressedImage.name)
        form.set('message', text)
        form.set('history', JSON.stringify(history))
        response = await fetch('/api/v1/ai/chat-image', {
          method: 'POST',
          body: form,
          signal: controller.signal,
        })
      } else {
        response = await fetch('/api/v1/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, history }),
          signal: controller.signal,
        })
      }
      const payload = (await response
        .json()
        .catch(() => null)) as ChatApiResponse | null

      if (!response.ok || !payload?.success || !payload.data?.reply) {
        const apiMessage = payload?.message
        throw new Error(
          apiMessage ||
            'Asisten sedang tidak tersedia. Silakan coba lagi atau hubungi kami melalui WhatsApp.',
        )
      }

      if (!mountedRef.current || controller.signal.aborted) return
      const extractedSummary = payload.data.extracted_info?.summary?.trim()
      if (attachment && extractedSummary) {
        setMessages((current) =>
          current.map((message) =>
            message.id === userMessageId
              ? {
                  ...message,
                  historyText: [text, extractedSummary]
                    .filter(Boolean)
                    .join(' — '),
                }
              : message,
          ),
        )
      }
      setMessages((current) => [
        ...current,
        {
          id: nextIdRef.current++,
          role: 'assistant',
          text: payload.data!.reply!,
          intent: payload.data!.intent,
          sources: payload.data!.sources ?? [],
          escalateToWa: payload.data!.escalate_to_wa ?? false,
          whatsappUrl: payload.data!.whatsapp_url,
          showWaButton: payload.data!.show_wa_button ?? false,
          waCtaLabel: payload.data!.wa_cta_label ?? undefined,
        },
      ])
    } catch (error) {
      if (controller.signal.aborted || !mountedRef.current) return
      setMessages((current) => [
        ...current,
        {
          id: nextIdRef.current++,
          role: 'assistant',
          text:
            error instanceof Error && error.message
              ? error.message
              : 'Asisten sedang tidak tersedia. Silakan coba lagi atau hubungi kami melalui WhatsApp.',
          isError: true,
          whatsappUrl: FALLBACK_WHATSAPP_URL,
        },
      ])
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
        pendingRef.current = false
        if (mountedRef.current && !controller.signal.aborted) setIsTyping(false)
      }
    }
  }

  function resetChat() {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    pendingRef.current = false
    nextIdRef.current = 1
    setIsTyping(false)
    setMessages([GREETING])
    setInput('')
    for (const url of objectUrlsRef.current) URL.revokeObjectURL(url)
    objectUrlsRef.current.clear()
    setPendingImage(null)
    setAttachmentError('')
    if (imageInputRef.current) imageInputRef.current.value = ''
    if (inputRef.current) inputRef.current.style.height = 'auto'
  }

  function closeAfterProductNavigation() {
    if (window.matchMedia('(max-width: 819px)').matches) setOpen(false)
  }

  return (
    <div
      className={`pointer-events-none fixed z-40 flex flex-col items-end gap-3 ${
        open
          ? 'inset-0'
          : 'inset-x-4 bottom-[calc(72px+env(safe-area-inset-bottom))]'
      } min-[820px]:inset-x-auto min-[820px]:top-auto min-[820px]:right-6 min-[820px]:bottom-6`}
    >
      {open && (
        <section
          id="chat-widget-panel"
          role="dialog"
          aria-label="Asisten Mitra Mulia Teknik"
          className="rise-in pointer-events-auto flex flex-col overflow-hidden max-[819px]:absolute max-[819px]:inset-x-0 max-[819px]:top-[77px] max-[819px]:bottom-[calc(59px+env(safe-area-inset-bottom))] max-[819px]:h-auto max-[819px]:w-full max-[819px]:rounded-none min-[820px]:h-[min(500px,calc(100vh-11rem))] min-[820px]:w-[380px]"
        >
          <header className="flex shrink-0 items-center gap-3 bg-[var(--brand-blue)] px-4 py-3 text-white">
            <span
              className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15"
              aria-hidden="true"
            >
              <Bot size={19} />
            </span>

            <div className="min-w-0">
              <p className="m-0 truncate text-sm font-semibold">
                Asisten Mitra Mulia Teknik
              </p>
              <p className="m-0 mt-0.5 flex items-center gap-1.5 text-[11px] text-white/85">
                <span
                  className="inline-block size-1.5 rounded-full bg-[#4ADE80]"
                  aria-hidden="true"
                />
                Online
              </p>
            </div>

            <button
              type="button"
              onClick={resetChat}
              aria-label="Reset chat"
              className="ml-auto inline-flex h-9 cursor-pointer items-center gap-1 rounded-full px-2 text-[11px] text-white/90 transition-colors hover:bg-white/15 hover:text-white"
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reset chat
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup chat"
              className="grid size-9 cursor-pointer place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div
            ref={messagesRef}
            className="scroll-thin flex flex-1 flex-col gap-3 overflow-y-auto bg-[#f4f7fb] px-3.5 py-4"
            role="log"
            aria-live="polite"
            aria-label="Riwayat percakapan"
          >
            {messages.map((message) => {
              const needsConfirmation = message.sources?.some(
                (source) => source.needs_confirmation,
              )
              const showWhatsApp =
                message.isError ||
                message.showWaButton ||
                message.escalateToWa ||
                needsConfirmation
              const ctaLabel = message.escalateToWa
                ? (message.waCtaLabel ?? 'Hubungi Teknisi via WhatsApp')
                : (message.waCtaLabel ?? 'Konfirmasi Stok & Tipe via WhatsApp')

              return (
                <div
                  key={message.id}
                  className={`max-w-[90%] px-3.5 py-2.5 text-sm leading-6 ${
                    message.role === 'user'
                      ? 'self-end rounded-xl rounded-br-sm bg-[var(--brand-blue)] text-white'
                      : message.isError
                        ? 'self-start rounded-xl rounded-bl-sm border border-red-200 bg-white text-[var(--sea-ink)]'
                        : 'self-start rounded-xl rounded-bl-sm border border-[var(--line)] bg-white text-[var(--sea-ink)]'
                  }`}
                >
                  {message.imagePreviewUrl && (
                    <img
                      src={message.imagePreviewUrl}
                      alt="Foto pelat identitas atau sparepart yang dikirim"
                      className="mb-2 max-h-40 max-w-full rounded-lg object-contain"
                    />
                  )}
                  <div>{renderFormattedText(message.text)}</div>

                  {!!message.sources?.length && (
                    <div className="mt-2 grid gap-1.5">
                      {message.sources.slice(0, 3).map((source, index) => (
                        <ProductCard
                          key={`${source.product_id}-${index}`}
                          source={source}
                          onNavigate={closeAfterProductNavigation}
                        />
                      ))}
                    </div>
                  )}

                  {showWhatsApp && (
                    <a
                      href={message.whatsappUrl || FALLBACK_WHATSAPP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex min-h-9 items-center justify-center rounded-lg bg-[var(--brand-blue)] px-3 py-1.5 text-xs font-semibold leading-4 text-white transition-colors hover:bg-[var(--brand-blue-hover)]"
                    >
                      {message.isError ? 'Hubungi kami via WhatsApp' : ctaLabel}
                    </a>
                  )}
                </div>
              )
            })}

            {!hasUserMessage && !pendingImage && (
              <div
                className="flex max-w-[90%] flex-wrap gap-1.5 self-start"
                aria-label="Saran pertanyaan"
              >
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isTyping}
                    onClick={() => void sendMessage(prompt)}
                    className="cursor-pointer rounded-full border border-[var(--line)] bg-white px-2.5 py-1.5 text-left text-[11px] leading-4 text-[var(--sea-ink)] transition-colors hover:border-[var(--brand-blue)] hover:text-[var(--brand-blue)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {isTyping && (
              <div
                className="flex items-center gap-1 self-start rounded-xl rounded-bl-sm border border-[var(--line)] bg-white px-3.5 py-3.5"
                aria-label="Asisten sedang mengetik"
              >
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="inline-block size-1.5 animate-bounce rounded-full bg-[#9AA3AF]"
                    style={{ animationDelay: `${dot * 120}ms` }}
                  />
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              void sendMessage()
            }}
            className="flex shrink-0 flex-col gap-2 border-t border-[var(--line)] bg-white p-3"
          >
            {pendingImage && (
              <div className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[#f4f7fb] p-2">
                <img
                  src={pendingImage.previewUrl}
                  alt="Pratinjau foto yang akan dikirim"
                  className="size-12 shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-xs font-medium text-[var(--sea-ink)]">
                    {pendingImage.file.name}
                  </p>
                  <p className="m-0 mt-0.5 text-[10px] leading-4 text-[#667085]">
                    Foto dibaca sementara oleh AI &amp; tidak disimpan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={removePendingImage}
                  aria-label="Hapus foto lampiran"
                  className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-[var(--sea-ink)] hover:bg-white"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
            )}

            {attachmentError && (
              <p className="m-0 text-xs text-red-700" role="alert">
                {attachmentError}
              </p>
            )}
            {pendingImage && input.trim().length > 500 && (
              <p className="m-0 text-xs text-red-700" role="alert">
                Keterangan foto maksimal 500 karakter.
              </p>
            )}

            <div className="flex items-end gap-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleImageSelection}
                aria-label="Pilih foto pelat identitas atau sparepart"
              />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={isTyping}
                aria-label="Lampirkan foto pelat identitas atau sparepart"
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg border border-[var(--line)] bg-white text-[var(--sea-ink)] transition-colors hover:border-[var(--brand-blue)] hover:text-[var(--brand-blue)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ImagePlus size={18} aria-hidden="true" />
              </button>
              <textarea
                ref={inputRef}
                rows={1}
                maxLength={pendingImage ? 500 : 1000}
                value={input}
                onChange={(event) => {
                  setInput(event.target.value)
                  resizeTextarea(event.target)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    void sendMessage()
                  }
                }}
                placeholder={
                  pendingImage ? 'Tambah keterangan foto...' : 'Ketik pesan...'
                }
                aria-label="Tulis pesan"
                className="min-h-10 max-h-28 min-w-0 flex-1 resize-none rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm leading-6 text-[var(--sea-ink)] outline-none transition-colors placeholder:text-[#9AA1AB] focus:border-[var(--brand-blue)]"
              />

              <button
                type="submit"
                disabled={!canSend}
                aria-label="Kirim pesan"
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg bg-[var(--brand-blue)] text-white transition-colors hover:bg-[var(--brand-blue-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={17} aria-hidden="true" />
              </button>
            </div>
          </form>
        </section>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka chat"
          aria-expanded={open}
          aria-controls="chat-widget-panel"
          className="rise-in pointer-events-auto grid size-14 cursor-pointer place-items-center rounded-full bg-[var(--brand-blue)] text-white transition-colors hover:bg-[var(--brand-blue-hover)]"
        >
          <MessageCircle size={22} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
