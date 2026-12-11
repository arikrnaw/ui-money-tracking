import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Bell, CheckCheck, CheckCircle2, Info, Settings, X } from 'lucide-react'
import { notificationsApi, type NotificationItem } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { GlassButton } from '@/components/glass/glass-surfaces'
import { GlassPopover, GlassPopoverContent, GlassPopoverTrigger } from '@/components/glass/glass-overlays'
import { cn } from '@/lib/utils'

function formatRelativeTime(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Baru saja'
  if (mins < 60) return `${mins} mnt lalu`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} jam lalu`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days} hari lalu`
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
}

const SEVERITY_STYLE: Record<
  NotificationItem['severity'],
  { icon: typeof Info; badgeClass: string }
> = {
  danger: { icon: AlertTriangle, badgeClass: 'bg-[var(--danger-surface)] text-[var(--danger)]' },
  warning: { icon: AlertTriangle, badgeClass: 'bg-[var(--warning-surface)] text-[var(--warning)]' },
  success: { icon: CheckCircle2, badgeClass: 'bg-[var(--success-surface)] text-[var(--success)]' },
  info: { icon: Info, badgeClass: 'bg-[var(--info-surface)] text-[var(--info)]' },
}

export function NotificationBell() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const activeHouseholdId = useAuthStore((s) => s.activeHouseholdId)
  const [open, setOpen] = useState(false)

  const { data } = useQuery({
    queryKey: ['notifications', 'inbox', activeHouseholdId],
    queryFn: () => notificationsApi.list(25),
    refetchInterval: 45000,
    enabled: Boolean(activeHouseholdId),
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
    },
  })

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
    },
  })

  const removeMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
    },
  })

  const unreadCount = data?.unread_count || 0
  const items = data?.items || []

  const handleOpenItem = (item: NotificationItem) => {
    if (!item.is_read) markReadMutation.mutate(item.id)
    setOpen(false)
    if (item.action_url) navigate(item.action_url)
  }

  return (
    <GlassPopover open={open} onOpenChange={setOpen}>
      <GlassPopoverTrigger asChild>
        <GlassButton
          variant="glass"
          size="icon"
          aria-label="Notifikasi"
          className="relative"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[var(--destructive)] px-1 text-[10px] font-bold leading-none text-white shadow-sm">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </GlassButton>
      </GlassPopoverTrigger>

      <GlassPopoverContent align="end" className="w-[min(380px,calc(100vw-1.5rem))] p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-sm font-semibold text-[var(--foreground)]">Notifikasi</h3>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                {unreadCount} baru
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--primary)] hover:underline cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Tandai semua dibaca
            </button>
          )}
        </div>

        <div className="max-h-[360px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
          {items.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <Bell className="mx-auto h-7 w-7 text-[var(--muted-foreground)] opacity-45" />
              <p className="mt-2 text-xs font-medium text-[var(--foreground)]">Belum ada notifikasi</p>
              <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                Peringatan budget, pengingat H-1 tagihan, dan rekap otomatis akan muncul di sini.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const sev = SEVERITY_STYLE[item.severity] || SEVERITY_STYLE.info
              const Icon = sev.icon
              return (
                <div
                  key={item.id}
                  className={cn(
                    'group relative flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[var(--surface-hover)]',
                    !item.is_read && 'bg-[var(--primary)]/6',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="flex flex-1 items-start gap-3 text-left min-w-0 cursor-pointer"
                  >
                    <div className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', sev.badgeClass)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        {!item.is_read && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
                        )}
                        <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                          {item.title || 'Notifikasi'}
                        </p>
                      </div>
                      {item.message_preview && (
                        <p className="line-clamp-2 text-[11px] leading-relaxed text-[var(--muted-foreground)] whitespace-pre-line">
                          {item.message_preview}
                        </p>
                      )}
                      <div className="flex items-center gap-2 pt-0.5 text-[10px] text-[var(--subtle-foreground)]">
                        <span>{formatRelativeTime(item.sent_at)}</span>
                        {item.sent_via_whatsapp && <span>· Terkirim ke WA</span>}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-label="Hapus notifikasi"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeMutation.mutate(item.id)
                    }}
                    className="mt-0.5 rounded-lg p-1 text-[var(--muted-foreground)] opacity-60 hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)] hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            })
          )}
        </div>

        <div className="border-t border-[var(--border-subtle)] px-4 py-2.5">
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              navigate('/settings')
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1 text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] cursor-pointer transition-colors"
          >
            <Settings className="h-3.5 w-3.5" />
            Atur Preferensi Notifikasi
          </button>
        </div>
      </GlassPopoverContent>
    </GlassPopover>
  )
}
