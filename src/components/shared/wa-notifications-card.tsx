import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, BellOff, BellRing, Send, Smartphone, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { notificationsApi, type NotificationPreferences } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { getErrorMessage } from '@/lib/axios'
import {
  getCurrentPushSubscription,
  isIosDevice,
  isStandalonePwa,
  isWebPushSupported,
  subscribeBrowserPush,
  unsubscribeBrowserPush,
} from '@/lib/web-push'
import { GlassButton, GlassCard } from '@/components/glass/glass-surfaces'
import { GlassBadge } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

const ITEMS: Array<{
  key: keyof NotificationPreferences
  title: string
  description: string
}> = [
  {
    key: 'budget_alerts',
    title: 'Peringatan Budget 80% & 100%',
    description: 'Notif otomatis ke Push HP, Lonceng & WA begitu pengeluaran kategori menyentuh 80% atau melebihi batas.',
  },
  {
    key: 'recurring_reminders',
    title: 'Pengingat H-1 Tagihan Rutin',
    description: 'Diingatkan H-1 (mulai 08:00 WIB) sebelum tagihan bulanan/rutin jatuh tempo.',
  },
  {
    key: 'debt_reminders',
    title: 'Pengingat Jatuh Tempo Hutang/Piutang',
    description: 'Pengingat H-1 dan Hari-H untuk hutang atau piutang yang belum lunas.',
  },
  {
    key: 'auto_post_confirm',
    title: 'Konfirmasi Auto-Post Tagihan',
    description: 'Kirim ringkasan otomatis setiap kali jadwal rutin Auto-Post tercatat.',
  },
  {
    key: 'weekly_summary',
    title: 'Rekap Mingguan Otomatis',
    description: 'Dikirim tiap Minggu malam (19:00 WIB) berisi arus kas 7 hari terakhir.',
  },
  {
    key: 'monthly_summary',
    title: 'Rekap Akhir Bulan Otomatis',
    description: 'Dikirim tiap tanggal terakhir bulan (19:00 WIB) berisi laporan bulanan & net worth.',
  },
  {
    key: 'login_alerts',
    title: 'Notif Aktivitas Login (WA Pribadi & Push)',
    description: 'Peringatan keamanan tiap ada login baru (Email/Google) lengkap dengan perangkat & IP — dikirim pribadi, tidak ke grup WA.',
  },
  {
    key: 'activity_logs',
    title: 'Log Aktivitas Transaksi & Buku Kas (WA Pribadi)',
    description: 'Pantau real-time saat ada transaksi baru, edit/hapus transaksi, sesuaikan saldo, atau ubah anggota — hanya ke WA pribadi Owner & Push HP.',
  },
]

export function WaNotificationsCard() {
  const queryClient = useQueryClient()
  const activeHouseholdId = useAuthStore((s) => s.activeHouseholdId)

  const [localEndpoint, setLocalEndpoint] = useState<string | null>(null)
  const [pushBusy, setPushBusy] = useState(false)

  const iosBrowserNeedsInstall = isIosDevice() && !isStandalonePwa()
  const pushSupported = isWebPushSupported()

  const { data } = useQuery({
    queryKey: ['notifications', 'settings', activeHouseholdId],
    queryFn: () => notificationsApi.getSettings(),
  })

  const { data: pushStatus } = useQuery({
    queryKey: ['notifications', 'push-status'],
    queryFn: () => notificationsApi.pushStatus(),
  })

  useEffect(() => {
    let active = true
    getCurrentPushSubscription().then((sub) => {
      if (active) setLocalEndpoint(sub?.endpoint || null)
    })
    return () => {
      active = false
    }
  }, [pushStatus?.subscribed_count])

  const isThisDeviceSubscribed = Boolean(
    localEndpoint && pushStatus?.devices?.some((d) => d.endpoint === localEndpoint),
  )

  const toggleMutation = useMutation({
    mutationFn: (patch: Partial<NotificationPreferences>) => notificationsApi.updateSettings(patch),
    onSuccess: (updated) => {
      queryClient.setQueryData(['notifications', 'settings', activeHouseholdId], updated)
      toast.success('Preferensi notifikasi disimpan.')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const testMutation = useMutation({
    mutationFn: (kind: 'ping' | 'recap') => notificationsApi.sendTest(kind),
    onSuccess: (res) => {
      const channels = ['Lonceng Aplikasi']
      if (res.sent_push) channels.push(`${res.push_delivered_count || 1} Push HP`)
      if (res.sent_whatsapp) channels.push(`${res.delivered_count} WA`)
      toast.success(`Notifikasi tes terkirim ke ${channels.join(', ')}!`)
      queryClient.invalidateQueries({ queryKey: ['notifications', 'settings', activeHouseholdId] })
      queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const testPushMutation = useMutation({
    mutationFn: () => notificationsApi.pushTest(),
    onSuccess: (res) => {
      if (res.sent) {
        toast.success(`Tes Push terkirim ke ${res.sent_count} perangkat! Cek lockscreen / notif HP kamu.`)
      } else {
        toast.warning('Belum ada perangkat aktif yang menerima Push. Coba aktifkan ulang di perangkat ini.')
      }
      queryClient.invalidateQueries({ queryKey: ['notifications', 'push-status'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const removeDeviceMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.pushUnsubscribe({ id }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['notifications', 'push-status'], updated)
      toast.success('Perangkat push dihapus.')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const handleEnablePush = async () => {
    if (!pushStatus?.vapid_public_key) {
      toast.error('Server belum mengatur VAPID_PUBLIC_KEY & VAPID_PRIVATE_KEY di .env.')
      return
    }
    setPushBusy(true)
    try {
      const subPayload = await subscribeBrowserPush(pushStatus.vapid_public_key)
      const updated = await notificationsApi.pushSubscribe(subPayload)
      setLocalEndpoint(subPayload.endpoint)
      queryClient.setQueryData(['notifications', 'push-status'], updated)
      toast.success('Push Notification aktif di perangkat ini! Notifikasi sekarang masuk ke lockscreen.')
    } catch (err) {
      toast.error(getErrorMessage(err, err instanceof Error ? err.message : 'Gagal mengaktifkan Push Notification.'))
    } finally {
      setPushBusy(false)
    }
  }

  const handleDisablePush = async () => {
    setPushBusy(true)
    try {
      const endpoint = (await unsubscribeBrowserPush()) || localEndpoint
      if (endpoint) {
        const updated = await notificationsApi.pushUnsubscribe({ endpoint })
        queryClient.setQueryData(['notifications', 'push-status'], updated)
      }
      setLocalEndpoint(null)
      toast.success('Push Notification dimatikan untuk perangkat ini.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mematikan Push Notification.'))
    } finally {
      setPushBusy(false)
    }
  }

  const prefs = data?.preferences

  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[var(--primary)]" />
            <h2 className="font-display text-base font-semibold">Notifikasi Pintar (Push HP, Aplikasi &amp; WhatsApp)</h2>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            Aktifkan pengingat otomatis budget, tagihan rutin, jatuh tempo hutang, dan rekap berkala ke Lockscreen HP, Lonceng Aplikasi, &amp; WhatsApp.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <GlassBadge variant={isThisDeviceSubscribed ? 'success' : 'default'}>
            {isThisDeviceSubscribed
              ? `Push Aktif (${pushStatus?.subscribed_count || 1} perangkat)`
              : pushStatus?.subscribed_count
                ? `Push: ${pushStatus.subscribed_count} perangkat lain`
                : 'Push HP Nonaktif'}
          </GlassBadge>
          <GlassBadge variant={data?.whatsapp_ready ? 'success' : 'warning'}>
            {data?.whatsapp_ready
              ? data.target_mode === 'group'
                ? 'Target: Grup WA Keluarga'
                : `WA Siap (${data.target_count} nomor)`
              : 'Nomor WA Belum Diisi'}
          </GlassBadge>
        </div>
      </div>

      {/* Web Push Notification Lockscreen Box (iOS 16.4+ PWA, Android & Desktop) */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)]/15 text-[var(--primary)]">
              <Smartphone className="h-4 w-4" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-semibold text-[var(--foreground)]">
                Push Notification Lockscreen (Gratis — iPhone Safari 16.4+ &amp; Android)
              </p>
              <p className="text-[11px] leading-relaxed text-[var(--muted-foreground)]">
                Notifikasi langsung muncul di layar kunci HP meski aplikasi sedang ditutup.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isThisDeviceSubscribed ? (
              <>
                <GlassButton
                  variant="glass"
                  size="sm"
                  disabled={testPushMutation.isPending}
                  onClick={() => testPushMutation.mutate()}
                >
                  <BellRing className="h-3.5 w-3.5" />
                  Tes Push HP
                </GlassButton>
                <GlassButton
                  variant="glass"
                  size="sm"
                  disabled={pushBusy}
                  onClick={handleDisablePush}
                  className="text-[var(--danger)]"
                >
                  <BellOff className="h-3.5 w-3.5" />
                  Matikan
                </GlassButton>
              </>
            ) : (
              <GlassButton
                variant="primary"
                size="sm"
                disabled={pushBusy || !pushSupported || !pushStatus?.configured || iosBrowserNeedsInstall}
                onClick={handleEnablePush}
              >
                <BellRing className="h-3.5 w-3.5" />
                {pushBusy ? 'Mengaktifkan...' : 'Aktifkan Push di Perangkat Ini'}
              </GlassButton>
            )}
          </div>
        </div>

        {iosBrowserNeedsInstall && (
          <div className="rounded-xl border border-[var(--warning-border)] bg-[var(--warning-surface)] px-3 py-2 text-[11px] text-[var(--warning)]">
            <strong>Khusus iPhone / iPad:</strong> Safari mewajibkan aplikasi dipasang ke Home Screen dulu agar Push aktif.
            Ketuk tombol <strong>Share (↑)</strong> di Safari → pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong> → buka Chilo Money dari ikon baru tersebut, lalu tekan <strong>Aktifkan Push</strong> di sini.
          </div>
        )}

        {!iosBrowserNeedsInstall && !pushSupported && (
          <p className="text-[11px] text-[var(--muted-foreground)]">
            Browser ini belum mendukung Web Push Notification (pastikan akses lewat HTTPS dan gunakan Safari iOS 16.4+, Chrome, atau Edge).
          </p>
        )}

        {pushStatus && !pushStatus.configured && (
          <p className="text-[11px] text-[var(--warning)]">
            Web Push belum dikonfigurasi di server. Isi <code>VAPID_PUBLIC_KEY</code> &amp; <code>VAPID_PRIVATE_KEY</code> di file <code>.env</code> backend.
          </p>
        )}

        {pushStatus && pushStatus.devices.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {pushStatus.devices.map((dev) => {
              const isCurrent = dev.endpoint === localEndpoint
              return (
                <span
                  key={dev.id}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px]',
                    isCurrent
                      ? 'border-[var(--primary)]/40 bg-[var(--primary)]/10 text-[var(--foreground)] font-medium'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-solid)] text-[var(--muted-foreground)]',
                  )}
                >
                  <Smartphone className="h-3 w-3 text-[var(--primary)]" />
                  {dev.device_label || 'Perangkat'}
                  {isCurrent && ' (ini)'}
                  <button
                    type="button"
                    aria-label={`Hapus ${dev.device_label || 'perangkat'}`}
                    onClick={() => (isCurrent ? handleDisablePush() : removeDeviceMutation.mutate(dev.id))}
                    className="ml-0.5 text-[var(--muted-foreground)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              )
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {ITEMS.map((item) => {
          const defaultOn = item.key !== 'login_alerts' && item.key !== 'activity_logs'
          const enabled = prefs ? Boolean(prefs[item.key]) : defaultOn
          return (
            <button
              key={item.key}
              type="button"
              disabled={!prefs || toggleMutation.isPending}
              onClick={() => toggleMutation.mutate({ [item.key]: !enabled })}
              className={cn(
                'flex items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer disabled:opacity-60',
                enabled
                  ? 'border-[var(--primary)]/40 bg-[var(--primary)]/8'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)]',
              )}
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-semibold text-[var(--foreground)]">{item.title}</p>
                <p className="text-[11px] leading-relaxed text-[var(--muted-foreground)]">{item.description}</p>
              </div>
              <span
                className={cn(
                  'mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors',
                  enabled ? 'bg-[var(--primary)]' : 'bg-[var(--border-strong)]',
                )}
              >
                <span
                  className={cn(
                    'h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
                    enabled ? 'translate-x-4' : 'translate-x-0',
                  )}
                />
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
        <p className="text-[11px] text-[var(--muted-foreground)]">
          Notifikasi otomatis dikirim ke Lockscreen HP (jika Push aktif), ikon Lonceng Aplikasi, dan WhatsApp.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <GlassButton
            variant="glass"
            size="sm"
            disabled={testMutation.isPending}
            onClick={() => testMutation.mutate('ping')}
          >
            <Send className="h-3.5 w-3.5" />
            Tes Notif
          </GlassButton>
          <GlassButton
            variant="primary"
            size="sm"
            disabled={testMutation.isPending}
            onClick={() => testMutation.mutate('recap')}
          >
            <Send className="h-3.5 w-3.5" />
            Kirim Contoh Rekap
          </GlassButton>
        </div>
      </div>
    </GlassCard>
  )
}
