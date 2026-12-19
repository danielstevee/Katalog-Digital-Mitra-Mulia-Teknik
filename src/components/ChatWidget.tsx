import { useEffect, useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { Bot, MessageCircle, Send, X } from 'lucide-react'

import { WHATSAPP_DISPLAY } from '@/lib/whatsapp'

type ChatRole = 'user' | 'assistant'

interface ChatMessage {
  id: number
  role: ChatRole
  text: string
}

const GREETING: ChatMessage = {
  id: 0,
  role: 'assistant',
  text: 'Halo! Saya asisten virtual Mitra Mulia Teknik. Ada yang bisa kami bantu terkait produk atau layanan kami?',
}

const DUMMY_REPLIES = [
  'Terima kasih atas pesannya! Chatbot AI kami masih dalam tahap pengembangan, jadi balasan ini masih contoh.',
  'Baik, pertanyaan Anda sudah kami catat. Fitur chatbot lengkap akan segera hadir.',
  `Untuk informasi cepat, silakan hubungi tim kami melalui halaman Kontak atau WhatsApp ${WHATSAPP_DISPLAY}.`,
]

const MAX_TEXTAREA_HEIGHT = 112

export default function ChatWidget() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)

  const nextIdRef = useRef(1)
  const replyIndexRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const messagesRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const hiddenOnAdmin = pathname === '/admin' || pathname.startsWith('/admin/')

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

    if (container) {
      container.scrollTop = container.scrollHeight
    }
  }, [messages, isTyping, open])

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  if (hiddenOnAdmin) return null

  const canSend = input.trim().length > 0 && !isTyping

  function resizeTextarea(el: HTMLTextAreaElement) {
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`
  }

  function sendMessage() {
    const text = input.trim()

    if (!text || isTyping) return

    setMessages((current) => [
      ...current,
      {
        id: nextIdRef.current++,
        role: 'user',
        text,
      },
    ])

    setInput('')

    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
    }

    setIsTyping(true)

    const reply = DUMMY_REPLIES[replyIndexRef.current % DUMMY_REPLIES.length]

    replyIndexRef.current += 1

    timerRef.current = setTimeout(() => {
      setMessages((current) => [
        ...current,
        {
          id: nextIdRef.current++,
          role: 'assistant',
          text: reply,
        },
      ])

      setIsTyping(false)
    }, 900)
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
              onClick={() => setOpen(false)}
              aria-label="Tutup chat"
              className="ml-auto grid size-9 cursor-pointer place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white"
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
            {messages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[85%] px-3.5 py-2.5 text-sm leading-6 ${
                  message.role === 'user'
                    ? 'self-end rounded-xl rounded-br-sm bg-[var(--brand-blue)] text-white'
                    : 'self-start rounded-xl rounded-bl-sm border border-[var(--line)] bg-white text-[var(--sea-ink)]'
                }`}
              >
                {message.text}
              </div>
            ))}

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
              sendMessage()
            }}
            className="flex shrink-0 items-end gap-2 border-t border-[var(--line)] bg-white p-3"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(event) => {
                setInput(event.target.value)
                resizeTextarea(event.target)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  sendMessage()
                }
              }}
              placeholder="Ketik pesan..."
              aria-label="Tulis pesan"
              className="min-h-10 max-h-28 flex-1 resize-none rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm leading-6 text-[var(--sea-ink)] outline-none transition-colors placeholder:text-[#9AA1AB] focus:border-[var(--brand-blue)]"
            />

            <button
              type="submit"
              disabled={!canSend}
              aria-label="Kirim pesan"
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg bg-[var(--brand-blue)] text-white transition-colors hover:bg-[var(--brand-blue-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={17} aria-hidden="true" />
            </button>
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
