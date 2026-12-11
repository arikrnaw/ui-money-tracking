import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, Send } from 'lucide-react'
import { toast } from 'sonner'
import { notificationsApi, type NotificationPreferences } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { getErrorMessage } from '@/lib/axios'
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
    description: 'Notif otomatis ke WA begitu pengeluaran kategori menyentuh 80% atau melebihi batas.',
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
    description: 'Kirim ringkasan ke WA setiap kali jadwal rutin Auto-Post otomatis tercatat.',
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
]

export function WaNotificationsCard() {
  const queryClient = useQueryClient()
  const activeHouseholdId = useAuthStore((s) => s.activeHouseholdId)

  const { data } = useQuery({
    queryKey: ['notifications', 'settings', activeHouseholdId],
    queryFn: () => notificationsApi.getSettings(),
  })

  const toggleMutation = useMutation({
    mutationFn: (patch: Partial<NotificationPreferences>) => notificationsApi.updateSettings(patch),
    onSuccess: (updated) => {
      queryClient.setQueryData(['notifications', 'settings', activeHouseholdId], updated)
      toast.success('Preferensi notifikasi WhatsApp disimpan.')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const testMutation = useMutation({
    mutationFn: (kind: 'ping' | 'recap') => notificationsApi.sendTest(kind),
    onSuccess: (res) => {
      if (res.sent_whatsapp) {
        toast.success(`Notifikasi tes terkirim ke Lonceng Aplikasi & ${res.delivered_count} tujuan WhatsApp!`)
      } else {
        toast.success('Notifikasi tes masuk ke Lonceng Aplikasi! (WhatsApp belum terhubung)')
      }
      queryClient.invalidateQueries({ queryKey: ['notifications', 'settings', activeHouseholdId] })
      queryClient.invalidateQueries({ queryKey: ['notifications', 'inbox'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const prefs = data?.preferences

  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[var(--primary)]" />
            <h2 className="font-display text-base font-semibold">Notifikasi Pintar (Aplikasi & WhatsApp)</h2>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            Aktifkan pengingat otomatis budget, tagihan rutin, jatuh tempo hutang, dan rekap berkala di Lonceng Aplikasi & WhatsApp.
          </p>
        </div>
        <GlassBadge variant={data?.whatsapp_ready ? 'success' : 'warning'}>
          {data?.whatsapp_ready
            ? data.target_mode === 'group'
              ? 'Target: Grup WA Keluarga'
              : `WA Siap (${data.target_count} nomor)`
            : 'Nomor WA Belum Diisi'}
        </GlassBadge>
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {ITEMS.map((item) => {
          const enabled = prefs ? Boolean(prefs[item.key]) : true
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
          Notifikasi selalu masuk ke ikon Lonceng Aplikasi, dan otomatis diteruskan ke WhatsApp jika nomor WA terhubung.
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
