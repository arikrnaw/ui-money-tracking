import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, KeyRound, Play, RefreshCw, Smartphone, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { shortcutsApi } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge } from '@/components/glass/glass-data-display'

export function SiriShortcutCard() {
  const qc = useQueryClient()
  const [freshToken, setFreshToken] = useState<string | null>(null)
  const [testText, setTestText] = useState('')
  const [testReply, setTestReply] = useState<string | null>(null)

  const { data: status } = useQuery({
    queryKey: ['shortcuts', 'status'],
    queryFn: () => shortcutsApi.status(),
  })

  const generateMut = useMutation({
    mutationFn: () => shortcutsApi.generateToken(),
    onSuccess: (res) => {
      setFreshToken(res.token)
      toast.success('Token Siri Shortcut dibuat! Salin sekarang dan simpan di Apple Shortcuts iPhone.')
      qc.invalidateQueries({ queryKey: ['shortcuts', 'status'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const revokeMut = useMutation({
    mutationFn: () => shortcutsApi.revokeToken(),
    onSuccess: () => {
      setFreshToken(null)
      toast.success('Token Siri Shortcut dicabut.')
      qc.invalidateQueries({ queryKey: ['shortcuts', 'status'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const testMut = useMutation({
    mutationFn: () => {
      if (!freshToken) throw new Error('Buat atau salin token baru dulu untuk uji coba.')
      return shortcutsApi.testQuickLog(freshToken, testText.trim())
    },
    onSuccess: (res) => {
      setTestReply(res.spoken_reply || res.reply)
      toast.success('Tes Siri Shortcut berhasil!')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const copyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val)
      toast.success(`${label} disalin ke clipboard!`)
    } catch {
      toast.error(`Gagal menyalin ${label}.`)
    }
  }

  const endpointUrl = status?.endpoint_url || `${window.location.origin}/api/v1/shortcuts/quick-log`

  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--foreground)]">
            <Smartphone className="h-4.5 w-4.5 text-[var(--primary)]" />
            Siri Shortcut &amp; iPhone Back-Tap (Gratis)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
            Catat transaksi, cek saldo, atau bikin pengingat langsung lewat <strong>&ldquo;Hey Siri&rdquo;</strong> atau <strong>ketuk belakang iPhone 2x</strong> tanpa buka aplikasi!
          </p>
        </div>
        <GlassBadge tone={status?.configured ? 'success' : 'neutral'} showIcon={false}>
          {status?.configured ? `Aktif (${status.token_prefix})` : 'Belum Aktif'}
        </GlassBadge>
      </div>

      {/* Endpoint URL */}
      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-[var(--foreground)]">Endpoint URL (POST JSON)</label>
        <div className="flex items-center gap-2">
          <GlassInput value={endpointUrl} readOnly className="font-mono text-xs" />
          <GlassButton variant="glass" size="sm" onClick={() => copyText(endpointUrl, 'Endpoint URL')}>
            <Copy className="h-3.5 w-3.5" />
            Salin
          </GlassButton>
        </div>
      </div>

      {/* Token actions */}
      <div className="flex flex-wrap items-center gap-2">
        <GlassButton
          variant="primary"
          size="sm"
          disabled={generateMut.isPending}
          onClick={() => generateMut.mutate()}
        >
          {status?.configured ? <RefreshCw className="h-3.5 w-3.5" /> : <KeyRound className="h-3.5 w-3.5" />}
          {status?.configured ? 'Buat Ulang Token' : 'Buat Token Siri Shortcut'}
        </GlassButton>
        {status?.configured && (
          <GlassButton
            variant="glass"
            size="sm"
            disabled={revokeMut.isPending}
            onClick={() => revokeMut.mutate()}
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
            Cabut Token
          </GlassButton>
        )}
      </div>

      {/* Newly generated token box */}
      {freshToken && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Token Pribadi Baru (salin sekarang, tidak ditampilkan lagi setelah refresh):
          </p>
          <div className="flex items-center gap-2">
            <GlassInput value={freshToken} readOnly className="font-mono text-xs" />
            <GlassButton variant="primary" size="sm" onClick={() => copyText(freshToken, 'Token Shortcut')}>
              <Copy className="h-3.5 w-3.5" />
              Salin
            </GlassButton>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <GlassInput
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              placeholder='Tes perintah (cth: "saldo dompet sekarang")'
              className="text-xs"
            />
            <GlassButton
              variant="glass"
              size="sm"
              disabled={!testText.trim() || testMut.isPending}
              onClick={() => testMut.mutate()}
            >
              <Play className="h-3.5 w-3.5" />
              Tes
            </GlassButton>
          </div>
          {testReply && (
            <p className="rounded-lg bg-[var(--surface-subtle)] p-2.5 text-xs text-[var(--foreground)]">
              🔊 Siri: &ldquo;{testReply}&rdquo;
            </p>
          )}
        </div>
      )}

      {/* 5-step Apple Shortcuts Guide */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-xs leading-relaxed text-[var(--muted-foreground)] space-y-1.5">
        <p className="font-semibold text-[var(--foreground)]">Cara pasang di iPhone (app Apple Shortcuts — 2 menit):</p>
        <ol className="list-decimal pl-4 space-y-1">
          <li>Buka app <strong>Shortcuts (Pintasan)</strong> di iPhone → ketuk <strong>+</strong> → beri nama <strong>Catat Keuangan</strong>.</li>
          <li>Tambah aksi <strong>Ask for Input</strong> (Teks) → prompt: <em>&ldquo;Catat apa?&rdquo;</em>.</li>
          <li>
            Tambah aksi <strong>Get Contents of URL</strong>:
            URL = <code>{endpointUrl}</code> · Method = <strong>POST</strong> · Header <code>X-Shortcut-Token</code> = token di atas · Request Body (JSON): key <code>text</code> = <em>Provided Input</em>.
          </li>
          <li>Tambah aksi <strong>Get Dictionary Value</strong> → key <code>data.spoken_reply</code> → lalu aksi <strong>Show Notification</strong> (atau <strong>Speak Text</strong> agar Siri membacakan hasilnya!).</li>
          <li>
            <em>(Opsional Back-Tap)</em> Buka <strong>Pengaturan iPhone → Aksesibilitas → Sentuh → Ketuk Bagian Belakang (Back Tap) → Ketuk Dua Kali → pilih &ldquo;Catat Keuangan&rdquo;</strong>.
          </li>
        </ol>
      </div>
    </GlassCard>
  )
}
