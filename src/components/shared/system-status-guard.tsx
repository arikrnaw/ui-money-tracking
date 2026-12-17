import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import { AlertTriangle, Info, Megaphone, RefreshCw, Wrench, X } from 'lucide-react'
import { toast } from 'sonner'
import { systemApi, type SystemRuntimeStatus } from '@/services/api'
import { API_BASE_URL } from '@/lib/axios'
import { useAuthStore } from '@/stores/auth.store'
import { GlassButton, GlassCard } from '@/components/glass/glass-surfaces'
import { cn } from '@/lib/utils'

function resolveSocketOrigin(): string {
  try {
    if (API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://')) {
      return new URL(API_BASE_URL).origin
    }
  } catch {
    // fallback to current origin
  }
  return window.location.origin
}

export function SystemStatusGuard({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient()
  const accessToken = useAuthStore((s) => s.accessToken)
  const clearSession = useAuthStore((s) => s.clearSession)
  const [dismissedKey, setDismissedKey] = useState<string | null>(null)

  const { data, refetch, isFetching } = useQuery({
    queryKey: ['system', 'runtime-status'],
    queryFn: () => systemApi.status(),
    refetchInterval: 60_000,
    staleTime: 15_000,
    retry: false,
  })

  // Live Socket.IO connection for instant Maintenance Mode, Banner, Force Logout, & Online Presence
  useEffect(() => {
    const socket = io(resolveSocketOrigin(), {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      auth: { token: accessToken || '' },
      reconnectionDelay: 2000,
      reconnectionDelayMax: 15000,
    })

    socket.on('system:settings', (nextSettings: Partial<SystemRuntimeStatus>) => {
      queryClient.setQueryData<SystemRuntimeStatus | undefined>(['system', 'runtime-status'], (prev) => ({
        app_name: prev?.app_name || 'api-money-tracking',
        env: prev?.env || 'production',
        server_time: new Date().toISOString(),
        maintenance_mode: nextSettings.maintenance_mode || prev?.maintenance_mode || { enabled: false, message: '' },
        announcement: nextSettings.announcement || prev?.announcement || { enabled: false, level: 'info', title: '', message: '' },
        feature_flags: nextSettings.feature_flags || prev?.feature_flags || {
          registration_enabled: true,
          google_oauth_enabled: true,
          ai_chat_enabled: true,
          whatsapp_bot_enabled: true,
          web_push_enabled: true,
        },
      }))
    })

    socket.on('user:force-logout', (payload?: { reason?: string }) => {
      clearSession()
      queryClient.clear()
      toast.error(payload?.reason || 'Sesi kamu telah diakhiri oleh administrator.')
    })

    socket.on('notification:new', (payload?: { title?: string; message?: string; severity?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
      if (payload?.title || payload?.message) {
        const text = payload.title ? `${payload.title}: ${payload.message || ''}` : payload.message || ''
        if (payload.severity === 'danger') toast.error(text)
        else if (payload.severity === 'warning') toast.warning(text)
        else toast.info(text)
      }
    })

    return () => {
      socket.disconnect()
    }
  }, [accessToken, clearSession, queryClient])

  if (data?.maintenance_mode?.enabled) {
    return (
      <div className="relative flex min-h-[100dvh] items-center justify-center bg-[var(--background)] p-5 text-[var(--foreground)]">
        <GlassCard className="w-full max-w-md p-6 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--warning-surface)] text-[var(--warning)] border border-[var(--warning-border)]">
            <Wrench className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold">Sedang Dalam Pemeliharaan</h1>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              {data.maintenance_mode.message || 'Sistem sedang dalam pemeliharaan berkala. Silakan coba beberapa saat lagi.'}
            </p>
          </div>
          <div className="pt-1">
            <GlassButton variant="primary" size="sm" disabled={isFetching} onClick={() => refetch()}>
              <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
              {isFetching ? 'Memeriksa...' : 'Cek Ulang Status'}
            </GlassButton>
          </div>
        </GlassCard>
      </div>
    )
  }

  const ann = data?.announcement
  const annKey = ann?.enabled ? `${ann.level}:${ann.title}:${ann.message}` : null
  const showBanner = Boolean(ann?.enabled && (ann.title || ann.message) && dismissedKey !== annKey)

  const bannerTone =
    ann?.level === 'danger'
      ? 'border-[var(--danger-border)] bg-[var(--danger-surface)] text-[var(--danger)]'
      : ann?.level === 'warning'
        ? 'border-[var(--warning-border)] bg-[var(--warning-surface)] text-[var(--warning)]'
        : 'border-[var(--primary)]/30 bg-[var(--primary)]/12 text-[var(--foreground)]'

  return (
    <>
      {showBanner && ann && (
        <div
          className={cn(
            'fixed inset-x-3 top-[calc(env(safe-area-inset-top,0px)+0.5rem)] z-[60] mx-auto flex max-w-3xl items-start justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs shadow-lg backdrop-blur-xl',
            bannerTone,
          )}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {ann.level === 'danger' || ann.level === 'warning' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : ann.title ? (
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
            )}
            <div className="min-w-0">
              {ann.title && <p className="font-semibold">{ann.title}</p>}
              {ann.message && <p className="opacity-90 leading-relaxed">{ann.message}</p>}
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup pengumuman"
            onClick={() => setDismissedKey(annKey)}
            className="shrink-0 rounded-lg p-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {children}
    </>
  )
}
