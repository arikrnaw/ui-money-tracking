import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bot,
  Check,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Send,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { aiApi, type AiPendingDraftSummary } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { getErrorMessage } from '@/lib/axios'
import { compressReceiptFile } from '@/lib/image-compress'
import { GlassButton } from '@/components/glass/glass-surfaces'
import { GlassTooltip, GlassTooltipContent, GlassTooltipTrigger } from '@/components/glass/glass-overlays'
import { cn } from '@/lib/utils'

interface LocalAttachment {
  id: string
  previewUrl: string
  base64: string
  mime_type: 'image/jpeg'
}

interface ChatBubbleItem {
  id: string
  direction: 'in' | 'out'
  body: string
  created_at: string
  images?: string[]
  pending?: boolean
}

const QUICK_PROMPTS = [
  'Cek saldo',
  'Rekap bulan ini',
  'Budget bulan ini',
  'Tagihan rutin',
]

function renderFormattedText(text: string) {
  // Render simple WhatsApp-like *bold* and _italic_ safely without dangerouslySetInnerHTML
  const lines = String(text || '').split('\n')
  return lines.map((line, lineIdx) => {
    const tokens = line.split(/(\*[^*]+\*|_[^_]+_)/g)
    return (
      <span key={lineIdx} className="block">
        {tokens.map((tok, idx) => {
          if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
            return (
              <strong key={idx} className="font-semibold">
                {tok.slice(1, -1)}
              </strong>
            )
          }
          if (tok.startsWith('_') && tok.endsWith('_') && tok.length > 2) {
            return (
              <em key={idx} className="italic opacity-90">
                {tok.slice(1, -1)}
              </em>
            )
          }
          return <span key={idx}>{tok}</span>
        })}
        {line === '' ? '\u00A0' : null}
      </span>
    )
  })
}

export function FloatingAiChat({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const activeHouseholdId = useAuthStore((s) => s.activeHouseholdId)
  const locale = useUIStore((s) => s.locale)

  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState<LocalAttachment[]>([])
  const [optimisticItems, setOptimisticItems] = useState<ChatBubbleItem[]>([])
  const [hasPendingDraft, setHasPendingDraft] = useState(false)
  const [pendingDrafts, setPendingDrafts] = useState<AiPendingDraftSummary[]>([])
  const [isListening, setIsListening] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const scrollEndRef = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null)
  const voiceBaseInputRef = useRef('')

  useEffect(() => {
    if (!open && recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore
      }
      setIsListening(false)
    }
  }, [open])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // ignore
        }
      }
    }
  }, [])

  const toggleVoiceInput = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop()
      } catch {
        // ignore
      }
      setIsListening(false)
      return
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRec) {
      toast.error('Browser ini belum mendukung Voice Input. Gunakan Safari iOS, Chrome, atau Edge.')
      return
    }

    try {
      const recognition = new SpeechRec()
      recognition.lang = locale === 'en' ? 'en-US' : 'id-ID'
      recognition.interimResults = true
      recognition.continuous = false
      recognition.maxAlternatives = 1

      voiceBaseInputRef.current = input.trim()

      recognition.onstart = () => {
        setIsListening(true)
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let transcript = ''
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0].transcript
        }
        const prefix = voiceBaseInputRef.current
        setInput(prefix ? `${prefix} ${transcript.trim()}` : transcript.trim())
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onerror = (event: any) => {
        setIsListening(false)
        if (event?.error === 'not-allowed') {
          toast.error('Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan browser.')
        } else if (event?.error && event.error !== 'no-speech' && event.error !== 'aborted') {
          toast.error(`Voice input gagal (${event.error}).`)
        }
      }

      recognition.onend = () => {
        setIsListening(false)
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setIsListening(false)
      toast.error('Gagal menyalakan mikrofon.')
    }
  }

  const { data: aiStatus } = useQuery({
    queryKey: ['ai', 'status', activeHouseholdId],
    queryFn: () => aiApi.status(),
    enabled: open,
  })

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ['ai', 'chat-history', activeHouseholdId],
    queryFn: () => aiApi.chatHistory(),
    enabled: open && Boolean(activeHouseholdId),
  })

  useEffect(() => {
    if (historyData) {
      setHasPendingDraft(Boolean(historyData.has_pending_draft))
      setPendingDrafts(historyData.pending_drafts || [])
    }
  }, [historyData])

  const messages: ChatBubbleItem[] = [
    ...(historyData?.messages || []).map((m) => ({
      id: m.id,
      direction: m.direction,
      body: m.body,
      created_at: m.created_at,
    })),
    ...optimisticItems,
  ]

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 60)
    return () => clearTimeout(timer)
  }, [open, messages.length])

  const sendMutation = useMutation({
    mutationFn: async ({ text, imgs, draftId }: { text: string; imgs: LocalAttachment[]; draftId?: string }) =>
      aiApi.chat({
        text: text.trim() || undefined,
        images: imgs.map((i) => ({ base64: i.base64, mime_type: i.mime_type })),
        draft_id: draftId,
      }),
    onMutate: ({ text, imgs }) => {
      const tempId = `opt-${Date.now()}`
      setOptimisticItems((prev) => [
        ...prev,
        {
          id: tempId,
          direction: 'in',
          body: text.trim() || (imgs.length > 1 ? `[${imgs.length} foto struk]` : '[Foto struk]'),
          images: imgs.map((i) => i.previewUrl),
          created_at: new Date().toISOString(),
          pending: true,
        },
      ])
    },
    onSuccess: (res) => {
      setOptimisticItems([])
      setHasPendingDraft(Boolean(res.has_pending_draft))
      setPendingDrafts(res.pending_drafts || [])
      queryClient.invalidateQueries({ queryKey: ['ai', 'chat-history', activeHouseholdId] })
      // Refresh seluruh data finansial kalau ada perubahan / mutasi dari AI
      if (res.created_transaction_ids?.length || res.provider !== 'command') {
        queryClient.invalidateQueries({ queryKey: ['transactions'] })
        queryClient.invalidateQueries({ queryKey: ['wallets'] })
        queryClient.invalidateQueries({ queryKey: ['analytics'] })
        queryClient.invalidateQueries({ queryKey: ['budgets'] })
        queryClient.invalidateQueries({ queryKey: ['goals'] })
        queryClient.invalidateQueries({ queryKey: ['debts'] })
        queryClient.invalidateQueries({ queryKey: ['recurring'] })
        queryClient.invalidateQueries({ queryKey: ['categories'] })
        queryClient.invalidateQueries({ queryKey: ['notifications'] })
      }
    },
    onError: (err) => {
      setOptimisticItems([])
      toast.error(getErrorMessage(err, 'Gagal mengirim pesan ke AI.'))
    },
  })

  const clearMutation = useMutation({
    mutationFn: () => aiApi.clearChatHistory(),
    onSuccess: () => {
      setOptimisticItems([])
      setHasPendingDraft(false)
      setPendingDrafts([])
      queryClient.invalidateQueries({ queryKey: ['ai', 'chat-history', activeHouseholdId] })
      toast.success('Riwayat chat AI dibersihkan.')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const handleSelectFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return

    const remaining = Math.max(0, 5 - attachments.length)
    if (remaining === 0) {
      toast.info('Maksimal 5 foto struk per pesan.')
      return
    }

    const picked = files.slice(0, remaining)
    try {
      const compressed = await Promise.all(picked.map((f) => compressReceiptFile(f)))
      setAttachments((prev) => [
        ...prev,
        ...compressed.map((c, idx) => ({
          id: `${Date.now()}-${idx}`,
          ...c,
        })),
      ])
    } catch {
      toast.error('Gagal memproses foto struk.')
    }
  }

  const handleSend = (overrideText?: string, targetDraftId?: string) => {
    if (sendMutation.isPending) return
    const textToSend = overrideText !== undefined ? overrideText : input
    const imgsToSend = overrideText !== undefined ? [] : attachments
    if (!textToSend.trim() && imgsToSend.length === 0) return

    if (overrideText === undefined) {
      setInput('')
      setAttachments([])
    }
    sendMutation.mutate({ text: textToSend, imgs: imgsToSend, draftId: targetDraftId })
  }

  const aiUnconfigured = aiStatus && aiStatus.active_source === 'none'

  if (!open) {
    return (
      <GlassTooltip delayDuration={180}>
        <GlassTooltipTrigger asChild>
          <button
            type="button"
            onClick={() => onOpenChange(true)}
            aria-label="Buka Asisten AI Vitra Money"
            className={cn(
              'glass-button-primary relative flex h-12 w-12 items-center justify-center rounded-full shadow-[0_12px_30px_rgba(5,150,105,0.42)] transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
            )}
          >
            <Sparkles className="h-5 w-5" />
          </button>
        </GlassTooltipTrigger>
        <GlassTooltipContent side="left">Chat Asisten AI</GlassTooltipContent>
      </GlassTooltip>
    )
  }

  return (
    <>
      {/* Subtle backdrop on mobile */}
      <div
        onClick={() => onOpenChange(false)}
        className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[2px] sm:hidden"
        aria-hidden="true"
      />

      {/* Responsive Chat Panel: Bottom Sheet on iPhone/Mobile, Floating Panel on Desktop */}
      <div
        className={cn(
          'glass-overlay fixed z-50 flex flex-col overflow-hidden text-[var(--foreground)] shadow-2xl',
          'inset-x-0 bottom-0 h-[min(86dvh,calc(100dvh-env(safe-area-inset-top,0px)-0.75rem))] rounded-t-[26px] rounded-b-none',
          'sm:inset-x-auto sm:right-5 sm:bottom-5 sm:h-[min(600px,calc(100dvh-5.5rem))] sm:w-[410px] sm:rounded-[26px]',
        )}
      >
        {/* Mobile grab handle */}
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-[var(--border-strong)] sm:hidden" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[var(--primary)]/18 text-[var(--primary)]">
              <Bot className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-display text-sm font-semibold">Vitra AI Assistant</h3>
              <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                {aiUnconfigured
                  ? 'API Key AI belum diatur'
                  : `Aktif · ${aiStatus?.primary_provider === 'openai' ? 'OpenAI' : 'Gemini'} · Catat & Scan Struk`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <GlassButton
                variant="ghost"
                size="icon-sm"
                title="Bersihkan riwayat chat"
                disabled={clearMutation.isPending}
                onClick={() => clearMutation.mutate()}
              >
                <Trash2 className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
              </GlassButton>
            )}
            <GlassButton
              variant="ghost"
              size="icon-sm"
              aria-label="Tutup chat AI"
              onClick={() => onOpenChange(false)}
            >
              <X className="h-4 w-4" />
            </GlassButton>
          </div>
        </div>

        {/* Warning banner if BYOK AI key not configured */}
        {aiUnconfigured && (
          <div className="flex items-center justify-between gap-2 border-b border-[var(--warning-border)] bg-[var(--warning-surface)] px-4 py-2 text-xs text-[var(--warning)]">
            <span>API Key Gemini/OpenAI belum diatur.</span>
            <button
              type="button"
              onClick={() => {
                onOpenChange(false)
                navigate('/settings')
              }}
              className="inline-flex items-center gap-1 font-semibold underline cursor-pointer shrink-0"
            >
              <Settings className="h-3 w-3" />
              Atur Key
            </button>
          </div>
        )}

        {/* Messages Area */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain touch-pan-y px-4 py-3.5 [-webkit-overflow-scrolling:touch]">
          {historyLoading ? (
            <div className="flex items-center justify-center py-12 text-xs text-[var(--muted-foreground)]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Memuat percakapan...
            </div>
          ) : messages.length === 0 ? (
            <div className="space-y-4 py-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)]">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-sm font-semibold">Halo! Mau catat atau cek apa hari ini?</p>
                <p className="mx-auto max-w-[280px] text-xs text-[var(--muted-foreground)]">
                  Ketik seperti chat WA (cth. <em>&ldquo;makan mie ayam 25rb cash&rdquo;</em>) atau unggah foto struk belanja — AI akan konfirmasi dulu sebelum mencatat!
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="glass-input rounded-full px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)] cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.direction === 'in'
              return (
                <div
                  key={msg.id}
                  className={cn('flex flex-col gap-1', isUser ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm',
                      isUser
                        ? 'rounded-br-md bg-[var(--primary)] text-white'
                        : 'rounded-bl-md border border-[var(--border-subtle)] bg-[var(--surface-solid)] text-[var(--foreground)]',
                      msg.pending && 'opacity-75',
                    )}
                  >
                    {msg.images && msg.images.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {msg.images.map((src, i) => (
                          <img
                            key={i}
                            src={src}
                            alt="Foto struk"
                            className="h-20 w-20 rounded-xl object-cover border border-white/25"
                          />
                        ))}
                      </div>
                    )}
                    <div className="break-words">{renderFormattedText(msg.body)}</div>
                  </div>
                </div>
              )
            })
          )}

          {sendMutation.isPending && (
            <div className="flex items-start">
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-[var(--border-subtle)] bg-[var(--surface-solid)] px-3.5 py-2.5 text-xs text-[var(--muted-foreground)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--primary)]" />
                Sedang memproses...
              </div>
            </div>
          )}

          {/* One-Tap Draft Confirmation Bar when AI is waiting for receipt confirmation */}
          {hasPendingDraft && !sendMutation.isPending && (
            pendingDrafts.length > 1 ? (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-medium text-[var(--muted-foreground)]">
                  Pilih struk yang mau dicatat atau dibatalkan ({pendingDrafts.length} draft):
                </p>
                <div className="space-y-1.5">
                  {pendingDrafts.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-solid)] px-3 py-2 shadow-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                          {d.index}. {d.title}
                        </p>
                        <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                          Rp {Math.round(d.amount || 0).toLocaleString('id-ID')} · {d.wallet_name}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <GlassButton
                          variant="primary"
                          size="sm"
                          onClick={() => handleSend('ya', d.id)}
                          className="h-7 px-2.5 text-[11px]"
                        >
                          <Check className="h-3 w-3" />
                          Catat
                        </GlassButton>
                        <GlassButton
                          variant="glass"
                          size="sm"
                          onClick={() => handleSend('batal', d.id)}
                          className="h-7 px-2 text-[11px] text-[var(--danger)]"
                          aria-label={`Batalkan draft ${d.title}`}
                        >
                          <X className="h-3 w-3" />
                        </GlassButton>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <GlassButton
                    variant="primary"
                    size="sm"
                    onClick={() => handleSend('ya semua')}
                    className="text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Catat Semua
                  </GlassButton>
                  <GlassButton
                    variant="glass"
                    size="sm"
                    onClick={() => handleSend('batal semua')}
                    className="text-xs text-[var(--danger)]"
                  >
                    <X className="h-3.5 w-3.5" />
                    Batal Semua
                  </GlassButton>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <GlassButton
                  variant="primary"
                  size="sm"
                  onClick={() => handleSend('ya', pendingDrafts[0]?.id)}
                  className="text-xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  Ya, Catat Sekarang
                </GlassButton>
                <GlassButton
                  variant="glass"
                  size="sm"
                  onClick={() => handleSend('batal', pendingDrafts[0]?.id)}
                  className="text-xs text-[var(--danger)]"
                >
                  <X className="h-3.5 w-3.5" />
                  Batalkan Draft
                </GlassButton>
              </div>
            )
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Attachment Preview Strip */}
        {attachments.length > 0 && (
          <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2">
            {attachments.map((att) => (
              <div key={att.id} className="relative shrink-0">
                <img
                  src={att.previewUrl}
                  alt="Preview struk"
                  className="h-14 w-14 rounded-xl border border-[var(--border-subtle)] object-cover"
                />
                <button
                  type="button"
                  aria-label="Hapus foto"
                  onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--destructive)] text-white shadow cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            <span className="text-[11px] text-[var(--muted-foreground)] whitespace-nowrap">
              {attachments.length}/5 foto struk
            </span>
          </div>
        )}

        {/* Live Voice Listening Pill */}
        {isListening && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--danger-border)] bg-[var(--danger-surface)] px-4 py-1.5 text-xs text-[var(--danger)]">
            <span className="inline-flex items-center gap-2 font-medium">
              <span className="h-2 w-2 rounded-full bg-[var(--danger)] animate-ping" />
              Mendengarkan suara ({locale === 'en' ? 'EN' : 'ID'})... silakan bicara
            </span>
            <button
              type="button"
              onClick={toggleVoiceInput}
              className="font-semibold underline cursor-pointer"
            >
              Selesai
            </button>
          </div>
        )}

        {/* Composer */}
        <div
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}
          className="flex shrink-0 items-end gap-1.5 sm:gap-2 border-t border-[var(--border-subtle)] px-3 pt-2.5 sm:pb-3"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleSelectFiles}
          />
          <GlassButton
            type="button"
            variant="glass"
            size="icon"
            title="Upload / Foto Struk (bisa multi-foto)"
            aria-label="Upload foto struk"
            disabled={sendMutation.isPending || attachments.length >= 5}
            onClick={() => fileInputRef.current?.click()}
            className="shrink-0"
          >
            <ImagePlus className="h-4 w-4" />
          </GlassButton>

          <GlassButton
            type="button"
            variant={isListening ? 'destructive' : 'glass'}
            size="icon"
            title={isListening ? 'Hentikan rekam suara' : 'Bicara ke AI (Voice Input)'}
            aria-label={isListening ? 'Hentikan rekam suara' : 'Voice Input'}
            disabled={sendMutation.isPending}
            onClick={toggleVoiceInput}
            className={cn('shrink-0', isListening && 'animate-pulse')}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </GlassButton>

          <textarea
            rows={1}
            placeholder={
              hasPendingDraft
                ? 'Ketik "ya", "batal", atau koreksinya...'
                : 'Ketik transaksi, tanya saldo, atau kirim foto struk...'
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            className="glass-input max-h-24 min-h-[38px] flex-1 resize-none rounded-2xl px-3.5 py-2 text-sm placeholder:text-[var(--subtle-foreground)]"
          />

          <GlassButton
            type="button"
            variant="primary"
            size="icon"
            aria-label="Kirim pesan"
            disabled={sendMutation.isPending || (!input.trim() && attachments.length === 0)}
            onClick={() => handleSend()}
            className="shrink-0"
          >
            <Send className="h-4 w-4" />
          </GlassButton>
        </div>
      </div>
    </>
  )
}
