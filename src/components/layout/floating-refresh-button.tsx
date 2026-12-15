import { useEffect, useRef, useState } from 'react'
import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { GlassTooltip, GlassTooltipContent, GlassTooltipTrigger } from '@/components/glass/glass-overlays'
import { FloatingAiChat } from './floating-ai-chat'
import { cn } from '@/lib/utils'

export function FloatingActionDock() {
  const queryClient = useQueryClient()
  const isFetchingCount = useIsFetching()
  const [refreshing, setRefreshing] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [dimmed, setDimmed] = useState(false)
  const lastScrollY = useRef(0)
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0
      if (y > lastScrollY.current + 12 && y > 80) {
        setDimmed(true)
      } else if (y < lastScrollY.current - 6 || y <= 40) {
        setDimmed(false)
      }
      lastScrollY.current = y

      if (settleTimer.current) clearTimeout(settleTimer.current)
      settleTimer.current = setTimeout(() => {
        setDimmed(false)
      }, 900)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (settleTimer.current) clearTimeout(settleTimer.current)
    }
  }, [])

  const handleRefresh = async () => {
    if (refreshing) return
    setRefreshing(true)
    try {
      await queryClient.invalidateQueries()
      await queryClient.refetchQueries({ type: 'active' })
      toast.success('Data terbaru berhasil dimuat!')
    } catch {
      toast.error('Gagal memuat ulang data.')
    } finally {
      setTimeout(() => setRefreshing(false), 350)
    }
  }

  const spinning = refreshing || isFetchingCount > 0

  return (
    <>
      {!chatOpen && (
        <div
          style={{
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.15rem)',
            right: 'calc(env(safe-area-inset-right, 0px) + 1.15rem)',
          }}
          className={cn(
            'fixed z-25 flex flex-col items-center gap-2.5 transition-all duration-300 ease-out',
            dimmed && !refreshing
              ? 'translate-y-1.5 scale-90 opacity-50 hover:opacity-100 hover:scale-100'
              : 'translate-y-0 scale-100 opacity-100',
          )}
        >
          <GlassTooltip delayDuration={180}>
            <GlassTooltipTrigger asChild>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                aria-label="Segarkan data terbaru"
                className={cn(
                  'glass-button-surface flex h-10 w-10 items-center justify-center rounded-full text-[var(--foreground)] shadow-[0_8px_22px_rgba(12,34,82,0.2)] transition-transform duration-150 active:scale-90 cursor-pointer disabled:cursor-wait',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                )}
              >
                <RefreshCw
                  className={cn(
                    'h-4 w-4 transition-transform duration-300',
                    spinning && 'animate-spin text-[var(--primary)]',
                  )}
                />
              </button>
            </GlassTooltipTrigger>
            <GlassTooltipContent side="left">Segarkan Data</GlassTooltipContent>
          </GlassTooltip>

          <FloatingAiChat open={false} onOpenChange={setChatOpen} />
        </div>
      )}

      {chatOpen && <FloatingAiChat open onOpenChange={setChatOpen} />}
    </>
  )
}

export const FloatingRefreshButton = FloatingActionDock
