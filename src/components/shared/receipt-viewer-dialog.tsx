import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Download, Loader2, ReceiptText } from 'lucide-react'
import { transactionsApi } from '@/services/api'
import { resolveMediaUrl } from '@/lib/axios'
import { formatShortDate } from '@/lib/format'
import { useUIStore } from '@/stores/ui.store'
import { MoneyAmount } from './money-amount'
import { GlassButton } from '@/components/glass/glass-surfaces'
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogHeader,
  GlassDialogTitle,
} from '@/components/glass/glass-overlays'

export function parseReceiptUrls(raw?: string | null): string[] {
  if (!raw || typeof raw !== 'string') return []
  const trimmed = raw.trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) {
        return parsed
          .filter((u): u is string => typeof u === 'string' && u.length > 0)
          .map((u) => resolveMediaUrl(u))
      }
    } catch {
      // fallback to single url
    }
  }
  return [resolveMediaUrl(trimmed)]
}

interface ReceiptViewerDialogProps {
  transactionId: string | null
  onOpenChange: (open: boolean) => void
}

export function ReceiptViewerDialog({ transactionId, onOpenChange }: ReceiptViewerDialogProps) {
  const locale = useUIStore((s) => s.locale)
  const [activeIndex, setActiveIndex] = useState(0)

  const { data: tx, isLoading } = useQuery({
    queryKey: ['transactions', 'detail', transactionId],
    queryFn: () => transactionsApi.detail(transactionId as string),
    enabled: Boolean(transactionId),
  })

  useEffect(() => {
    setActiveIndex(0)
  }, [transactionId])

  const urls = parseReceiptUrls(tx?.receipt_url)
  const currentUrl = urls[activeIndex] || urls[0]

  const handleDownload = () => {
    if (!currentUrl) return
    const a = document.createElement('a')
    a.href = currentUrl
    const safeTitle = (tx?.title || 'struk').toLowerCase().replace(/[^a-z0-9]+/gi, '-')
    a.download = `struk-${safeTitle}${urls.length > 1 ? `-${activeIndex + 1}` : ''}.jpg`
    a.click()
  }

  return (
    <GlassDialog open={Boolean(transactionId)} onOpenChange={onOpenChange}>
      <GlassDialogContent className="max-w-xl">
        <GlassDialogHeader>
          <GlassDialogTitle className="flex items-center gap-2">
            <ReceiptText className="h-4.5 w-4.5 text-[var(--primary)]" />
            Foto Struk Transaksi
          </GlassDialogTitle>
          {tx && (
            <GlassDialogDescription>
              {tx.title} · {formatShortDate(tx.transaction_date, locale)} ·{' '}
              <MoneyAmount amount={tx.type === 'expense' ? -tx.amount : tx.amount} signed colored />
            </GlassDialogDescription>
          )}
        </GlassDialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-14 text-xs text-[var(--muted-foreground)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Memuat foto struk...
          </div>
        ) : !currentUrl ? (
          <div className="py-10 text-center text-xs text-[var(--muted-foreground)]">
            Tidak ada foto struk tersimpan pada transaksi ini.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative flex max-h-[60dvh] items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black/25">
              <img
                src={currentUrl}
                alt={`Foto struk ${tx?.title || ''}`}
                className="max-h-[60dvh] w-auto object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {urls.length > 1 ? (
                <div className="flex items-center gap-2">
                  <GlassButton
                    variant="glass"
                    size="icon-sm"
                    disabled={activeIndex <= 0}
                    onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </GlassButton>
                  <span className="text-xs font-medium text-[var(--muted-foreground)] tabular-nums">
                    Foto {activeIndex + 1} / {urls.length}
                  </span>
                  <GlassButton
                    variant="glass"
                    size="icon-sm"
                    disabled={activeIndex >= urls.length - 1}
                    onClick={() => setActiveIndex((i) => Math.min(urls.length - 1, i + 1))}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </GlassButton>
                </div>
              ) : (
                <span className="text-xs text-[var(--muted-foreground)]">
                  {tx?.merchant ? `Merchant: ${tx.merchant}` : tx?.wallet_name || ''}
                </span>
              )}

              <GlassButton variant="glass" size="sm" onClick={handleDownload}>
                <Download className="h-3.5 w-3.5" />
                Unduh Foto
              </GlassButton>
            </div>
          </div>
        )}
      </GlassDialogContent>
    </GlassDialog>
  )
}
