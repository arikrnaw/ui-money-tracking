import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Sparkles,
  Trash2,
  User,
  Users,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { aiApi, type AiStatusResponse } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { getErrorMessage } from '@/lib/axios'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash']
const OPENAI_MODELS = ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini']

interface AiKeyConfigCardProps {
  defaultScope?: 'user' | 'household'
  lockedScope?: 'user' | 'household'
}

const SOURCE_LABELS: Record<AiStatusResponse['active_source'], { label: string; variant: 'success' | 'info' | 'warning' | 'default' }> = {
  household: { label: 'Aktif: Key Keluarga', variant: 'success' },
  user: { label: 'Aktif: Key Pribadi', variant: 'success' },
  ai_hub: { label: 'Aktif: AI Hub Terpusat', variant: 'info' },
  server: { label: 'Aktif: Key Default Server', variant: 'info' },
  none: { label: 'Belum Ada Key AI', variant: 'warning' },
}

export function AiKeyConfigCard({ defaultScope = 'user', lockedScope }: AiKeyConfigCardProps) {
  const queryClient = useQueryClient()
  const activeHouseholdId = useAuthStore((s) => s.activeHouseholdId)

  const [scope, setScope] = useState<'user' | 'household'>(lockedScope || defaultScope)
  const [primaryProvider, setPrimaryProvider] = useState<'gemini' | 'openai'>('gemini')
  const [geminiKey, setGeminiKey] = useState('')
  const [geminiModel, setGeminiModel] = useState('gemini-3.5-flash-lite')
  const [openaiKey, setOpenaiKey] = useState('')
  const [openaiModel, setOpenaiModel] = useState('gpt-4o-mini')
  const [showGeminiKey, setShowGeminiKey] = useState(false)
  const [showOpenaiKey, setShowOpenaiKey] = useState(false)

  const { data: status, isLoading } = useQuery({
    queryKey: ['ai', 'status', activeHouseholdId],
    queryFn: () => aiApi.status(),
  })

  const activeScopeData = scope === 'household' ? status?.household_config : status?.user_config
  const canEdit = scope === 'user' ? true : Boolean(status?.household_config?.can_edit)

  useEffect(() => {
    if (!activeScopeData) return
    setPrimaryProvider(activeScopeData.primary_provider || 'gemini')
    setGeminiModel(activeScopeData.gemini.model || 'gemini-3.5-flash-lite')
    setOpenaiModel(activeScopeData.openai.model || 'gpt-4o-mini')
    setGeminiKey('')
    setOpenaiKey('')
  }, [
    scope,
    activeHouseholdId,
    activeScopeData?.primary_provider,
    activeScopeData?.gemini.model,
    activeScopeData?.openai.model,
    activeScopeData?.updated_at,
  ])

  const saveMutation = useMutation({
    mutationFn: (override?: { clear_gemini_key?: boolean; clear_openai_key?: boolean }) =>
      aiApi.updateConfig({
        scope,
        primary_provider: primaryProvider,
        gemini_api_key: geminiKey.trim() || undefined,
        gemini_model: geminiModel,
        openai_api_key: openaiKey.trim() || undefined,
        openai_model: openaiModel,
        ...override,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['ai', 'status', activeHouseholdId], updated)
      queryClient.invalidateQueries({ queryKey: ['ai', 'status'] })
      setGeminiKey('')
      setOpenaiKey('')
      toast.success(
        scope === 'household'
          ? 'Konfigurasi API Key AI Buku Kas berhasil disimpan (terenkripsi).'
          : 'Konfigurasi API Key AI Pribadi berhasil disimpan (terenkripsi).',
      )
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const testMutation = useMutation({
    mutationFn: () =>
      aiApi.testConfig({
        scope,
        primary_provider: primaryProvider,
        gemini_api_key: geminiKey.trim() || undefined,
        gemini_model: geminiModel,
        openai_api_key: openaiKey.trim() || undefined,
        openai_model: openaiModel,
      }),
    onSuccess: (res) => {
      toast.success(`Koneksi AI berhasil! (${res.provider} · ${res.model} · ${res.latency_ms}ms)`)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const sourceBadge = status
    ? (SOURCE_LABELS[status.active_source] || SOURCE_LABELS.server)
    : SOURCE_LABELS.none

  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[var(--primary)]" />
            <h2 className="font-display text-base font-semibold">
              {lockedScope === 'household'
                ? 'API Key AI Buku Kas / Keluarga (BYOK)'
                : 'API Key AI Sendiri (BYOK — Per Akun & Per Keluarga)'}
            </h2>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            Gunakan API Key Gemini (gratis) atau OpenAI milik sendiri. Prioritas otomatis:{' '}
            <span className="font-medium text-[var(--foreground)]">
              Key Keluarga → Key Pribadi{status?.server_fallback_enabled ? ' → Key Server' : ''}
            </span>
            .
          </p>
        </div>
        <GlassBadge variant={sourceBadge.variant}>{sourceBadge.label}</GlassBadge>
      </div>

      {/* Scope Tabs */}
      {!lockedScope && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1.5">
          <button
            type="button"
            onClick={() => setScope('user')}
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-all cursor-pointer',
              scope === 'user'
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
            )}
          >
            <User className="h-3.5 w-3.5" />
            Key Akun Pribadi
            {status?.user_config.configured && (
              <CheckCircle2 className="h-3.5 w-3.5 opacity-90" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setScope('household')}
            disabled={!status?.household_config}
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-all cursor-pointer disabled:opacity-45',
              scope === 'household'
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
            )}
          >
            <Users className="h-3.5 w-3.5" />
            <span className="truncate">
              Key Keluarga ({status?.household_config?.name || 'Aktif'})
            </span>
            {status?.household_config?.configured && (
              <CheckCircle2 className="h-3.5 w-3.5 opacity-90 shrink-0" />
            )}
          </button>
        </div>
      )}

      {/* Scope Info Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
          <span>
            {scope === 'household'
              ? canEdit
                ? `Key ini dipakai bersama oleh seluruh anggota buku kas "${status?.household_config?.name || ''}".`
                : 'Hanya Owner buku kas yang dapat mengubah key keluarga. Kamu tetap bisa pasang key di tab Key Akun Pribadi.'
              : 'Key pribadi dipakai untuk akun kamu di semua buku kas yang belum mengatur key keluarga.'}
          </span>
        </div>
        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline shrink-0"
        >
          Buat Gemini Key Gratis
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Form Fields */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Provider Utama</label>
            <select
              value={primaryProvider}
              disabled={!canEdit || isLoading}
              onChange={(e) => setPrimaryProvider(e.target.value as 'gemini' | 'openai')}
              className="glass-input h-9.5 w-full rounded-xl px-3 text-xs text-[var(--foreground)] disabled:opacity-50"
            >
              <option value="gemini">Google Gemini (Utama)</option>
              <option value="openai">OpenAI GPT (Utama)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Model Gemini</label>
            <select
              value={GEMINI_MODELS.includes(geminiModel) ? geminiModel : 'gemini-3.5-flash-lite'}
              disabled={!canEdit || isLoading}
              onChange={(e) => setGeminiModel(e.target.value)}
              className="glass-input h-9.5 w-full rounded-xl px-3 text-xs text-[var(--foreground)] disabled:opacity-50"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Model OpenAI (Fallback)</label>
            <select
              value={OPENAI_MODELS.includes(openaiModel) ? openaiModel : 'gpt-4o-mini'}
              disabled={!canEdit || isLoading}
              onChange={(e) => setOpenaiModel(e.target.value)}
              className="glass-input h-9.5 w-full rounded-xl px-3 text-xs text-[var(--foreground)] disabled:opacity-50"
            >
              {OPENAI_MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Gemini Key */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">
              Google Gemini API Key
            </label>
            {activeScopeData?.gemini.configured && (
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-[var(--success)]">
                  Tersimpan: {activeScopeData.gemini.masked_key}
                </span>
                {canEdit && (
                  <button
                    type="button"
                    disabled={saveMutation.isPending}
                    onClick={() => saveMutation.mutate({ clear_gemini_key: true })}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--danger)] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Hapus
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="relative">
            <GlassInput
              type={showGeminiKey ? 'text' : 'password'}
              disabled={!canEdit}
              placeholder={
                activeScopeData?.gemini.configured
                  ? 'Kosongkan jika tetap pakai key tersimpan, atau isi key baru...'
                  : 'AIzaSy...'
              }
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              className="pr-10 font-mono text-xs"
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => setShowGeminiKey((v) => !v)}
              aria-label="Toggle visibility"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
            >
              {showGeminiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* OpenAI Key */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">
              OpenAI API Key (Opsional / Fallback Otomatis)
            </label>
            {activeScopeData?.openai.configured && (
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-[var(--info)]">
                  Tersimpan: {activeScopeData.openai.masked_key}
                </span>
                {canEdit && (
                  <button
                    type="button"
                    disabled={saveMutation.isPending}
                    onClick={() => saveMutation.mutate({ clear_openai_key: true })}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--danger)] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Hapus
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="relative">
            <GlassInput
              type={showOpenaiKey ? 'text' : 'password'}
              disabled={!canEdit}
              placeholder={
                activeScopeData?.openai.configured
                  ? 'Kosongkan jika tetap pakai key tersimpan, atau isi key baru...'
                  : 'sk-proj-... (opsional)'
              }
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              className="pr-10 font-mono text-xs"
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => setShowOpenaiKey((v) => !v)}
              aria-label="Toggle visibility"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
            >
              {showOpenaiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Actions */}
        {canEdit && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-[11px] text-[var(--muted-foreground)]">
              Key disimpan terenkripsi AES-256-GCM di server dan tidak pernah ditampilkan utuh lagi.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <GlassButton
                variant="glass"
                size="sm"
                disabled={
                  testMutation.isPending
                  || (!geminiKey.trim() && !openaiKey.trim() && !activeScopeData?.configured)
                }
                onClick={() => testMutation.mutate()}
              >
                <Zap className="h-3.5 w-3.5" />
                {testMutation.isPending ? 'Menguji...' : 'Tes Koneksi'}
              </GlassButton>
              <GlassButton
                variant="primary"
                size="sm"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate(undefined)}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Key AI'}
              </GlassButton>
            </div>
          </div>
        )}
      </div>
    </GlassCard>
  )
}
