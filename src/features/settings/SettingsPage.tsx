import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, Eye, EyeOff, Laptop, Link2, Lock, MessageSquare, Moon, Palette, Send, Sun, Unlink, Upload, User } from 'lucide-react'
import { toast } from 'sonner'
import { aiApi, authApi } from '@/services/api'
import type { OAuthProvider } from '@/types/api'
import { compressWallpaperFile } from '@/lib/image-compress'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { getErrorMessage, resolveMediaUrl } from '@/lib/axios'
import { ACCENT_PRESETS, WALLPAPER_PRESETS, type GlassIntensity, type ThemeMode } from '@/constants/wallpapers'
import { PageHeader } from '@/components/shared/page-header'
import { AiKeyConfigCard } from '@/components/shared/ai-key-config-card'
import { WaNotificationsCard } from '@/components/shared/wa-notifications-card'
import { SiriShortcutCard } from '@/components/shared/siri-shortcut-card'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

export function SettingsPage() {
  const queryClient = useQueryClient()
  const { user, setUser, activeHouseholdId } = useAuthStore()
  const {
    theme,
    setTheme,
    accentColor,
    glassIntensity,
    ambientBackdrop,
    customBackdropUrl,
    backdropDimLight,
    backdropDimDark,
    density,
    privacyMode,
    togglePrivacyMode,
    chiloPetEnabled,
    setChiloPetEnabled,
    updateAppearance,
  } = useUIStore()

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [whatsappPhone, setWhatsappPhone] = useState(user?.whatsapp_phone || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [aiTestText, setAiTestText] = useState('')
  const [aiTestReply, setAiTestReply] = useState<{ provider: string; reply: string } | null>(null)
  const wallpaperInputRef = useRef<HTMLInputElement>(null)

  const handleWallpaperUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Format file harus berupa gambar.')
      return
    }
    try {
      const compressed = await compressWallpaperFile(file)
      updateAppearance({ ambientBackdrop: 'custom', customBackdropUrl: compressed })
      toast.success('Wallpaper kustom disimpan ke akun kamu & tersinkron ke semua perangkat!')
    } catch {
      toast.error('Gagal memproses gambar wallpaper.')
    }
  }

  const { data: aiStatus } = useQuery({
    queryKey: ['ai', 'status', activeHouseholdId],
    queryFn: () => aiApi.status(),
  })

  const { data: oauthProviders } = useQuery({
    queryKey: ['auth', 'oauth-providers'],
    queryFn: () => authApi.oauthProviders(),
    staleTime: 5 * 60 * 1000,
  })

  const { data: connectedAccounts = [] } = useQuery({
    queryKey: ['auth', 'oauth-accounts'],
    queryFn: () => authApi.oauthAccounts(),
  })

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const linked = params.get('oauth_linked')
    const oauthErr = params.get('oauth_error')
    if (!linked && !oauthErr) return
    window.history.replaceState({}, document.title, window.location.pathname)
    if (oauthErr) {
      toast.error(oauthErr)
    } else if (linked) {
      toast.success('Akun Google berhasil dihubungkan!')
      queryClient.invalidateQueries({ queryKey: ['auth', 'oauth-accounts'] })
    }
  }, [queryClient])

  const linkOAuthMutation = useMutation({
    mutationFn: (provider: OAuthProvider) => authApi.oauthLinkUrl(provider),
    onSuccess: ({ url }) => {
      window.location.href = url
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const unlinkOAuthMutation = useMutation({
    mutationFn: (provider: OAuthProvider) => authApi.oauthUnlink(provider),
    onSuccess: (res) => {
      queryClient.setQueryData(['auth', 'oauth-accounts'], res.accounts)
      toast.success('Koneksi akun Google diputuskan.')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const profileMutation = useMutation({
    mutationFn: () =>
      authApi.updateProfile({
        full_name: fullName.trim(),
        whatsapp_phone: whatsappPhone.trim() || null,
      }),
    onSuccess: (updated) => {
      setUser(updated)
      setWhatsappPhone(updated.whatsapp_phone || '')
      toast.success('Profil & nomor WhatsApp berhasil disimpan.')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const simMutation = useMutation({
    mutationFn: () => aiApi.simulateWhatsapp(aiTestText.trim()),
    onSuccess: (res) => {
      setAiTestReply({ provider: res.provider, reply: res.reply })
      setAiTestText('')
      if (res.created_transaction_ids?.length) {
        queryClient.invalidateQueries({ queryKey: ['transactions'] })
        queryClient.invalidateQueries({ queryKey: ['wallets'] })
        queryClient.invalidateQueries({ queryKey: ['analytics'] })
        queryClient.invalidateQueries({ queryKey: ['budgets'] })
        toast.success(`${res.created_transaction_ids.length} transaksi tercatat via AI!`)
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const hasPassword = user?.has_password !== false

  const passwordMutation = useMutation({
    mutationFn: () =>
      authApi.changePassword({
        current_password: hasPassword ? currentPassword : undefined,
        new_password: newPassword,
      }),
    onSuccess: async () => {
      toast.success(hasPassword ? 'Password berhasil diubah.' : 'Password akun berhasil dibuat.')
      setCurrentPassword('')
      setNewPassword('')
      if (!hasPassword && user) {
        setUser({ ...user, has_password: true })
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pengaturan & Studio Tampilan Chilo"
        description="Kelola profil akun, keamanan password, privasi nominal, dan kustomisasi penuh Liquid Glass Chilo."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Profile */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[var(--primary)]" />
            <h2 className="font-display text-base font-semibold">Profil Akun</h2>
          </div>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--muted-foreground)]">Email</label>
              <GlassInput value={user?.email || ''} disabled />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--muted-foreground)]">Nama Lengkap</label>
              <GlassInput value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--muted-foreground)]">Nomor WhatsApp (untuk Bot WAHA + AI)</label>
              <GlassInput
                placeholder="cth. 6281234567890 atau 081234567890"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
              />
              <p className="text-[11px] text-[var(--muted-foreground)]">
                Hanya nomor WhatsApp yang terdaftar di sini yang bisa mencatat transaksi via WA.
              </p>
            </div>
            <GlassButton
              variant="primary"
              size="sm"
              disabled={!fullName.trim() || profileMutation.isPending}
              onClick={() => profileMutation.mutate()}
            >
              Simpan Profil
            </GlassButton>
          </div>
        </GlassCard>

        {/* Change Password & Privacy */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[var(--primary)]" />
            <h2 className="font-display text-base font-semibold">Keamanan & Privasi</h2>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
            <div className="flex items-center gap-2.5">
              {privacyMode ? <EyeOff className="h-4 w-4 text-[var(--warning)]" /> : <Eye className="h-4 w-4 text-[var(--primary)]" />}
              <div>
                <p className="text-xs font-semibold">Mode Privasi Nominal</p>
                <p className="text-[11px] text-[var(--muted-foreground)]">Samarkan seluruh angka rupiah (Rp •••••••)</p>
              </div>
            </div>
            <GlassButton variant="glass" size="sm" onClick={togglePrivacyMode}>
              {privacyMode ? 'Aktif' : 'Nonaktif'}
            </GlassButton>
          </div>

          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              {hasPassword ? 'Ubah Password' : 'Buat Password Akun (Opsional untuk login email)'}
            </p>
            {hasPassword && (
              <GlassInput
                type="password"
                placeholder="Password lama"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            )}
            <GlassInput
              type="password"
              placeholder="Password baru (min 8 karakter)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <GlassButton
              variant="glass"
              size="sm"
              disabled={(hasPassword && !currentPassword) || newPassword.length < 8 || passwordMutation.isPending}
              onClick={() => passwordMutation.mutate()}
            >
              {hasPassword ? 'Ubah Password' : 'Buat Password'}
            </GlassButton>
          </div>
        </GlassCard>
      </div>

      {/* Connected Google Account */}
      {(oauthProviders?.google.enabled || connectedAccounts.length > 0) && (() => {
        const linked = connectedAccounts.find((a) => a.provider === 'google')
        return (
          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-[var(--primary)]" />
              <div>
                <h2 className="font-display text-base font-semibold">Akun Login Terhubung (Google)</h2>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Hubungkan akun Google untuk masuk 1 klik tanpa mengetik password.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">Google</span>
                  <GlassBadge variant={linked ? 'success' : 'default'}>
                    {linked ? 'Terhubung' : 'Belum terhubung'}
                  </GlassBadge>
                </div>
                <p className="mt-0.5 truncate text-xs text-[var(--muted-foreground)]">
                  {linked ? linked.email || linked.display_name || 'Akun Google terhubung' : 'Login cepat pakai akun Google kamu'}
                </p>
              </div>

              {linked ? (
                <GlassButton
                  variant="ghost"
                  size="sm"
                  disabled={unlinkOAuthMutation.isPending}
                  onClick={() => unlinkOAuthMutation.mutate('google')}
                  className="text-[var(--danger)] shrink-0"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  Putuskan
                </GlassButton>
              ) : (
                <GlassButton
                  variant="glass"
                  size="sm"
                  disabled={linkOAuthMutation.isPending}
                  onClick={() => linkOAuthMutation.mutate('google')}
                  className="shrink-0"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Hubungkan
                </GlassButton>
              )}
            </div>
          </GlassCard>
        )
      })()}

      {/* Smart WhatsApp Notifications */}
      <WaNotificationsCard />

      {/* Siri Shortcut & iPhone Back-Tap */}
      <SiriShortcutCard />

      {/* BYOK AI API Key Configuration (Per Akun & Per Keluarga) */}
      <AiKeyConfigCard defaultScope="user" />

      {/* WhatsApp AI Assistant (WAHA + Gemini -> OpenAI Fallback) */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-[var(--primary)]" />
            <h2 className="font-display text-base font-semibold">WhatsApp AI Assistant (WAHA + Gemini / OpenAI)</h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <GlassBadge variant={aiStatus?.providers.gemini.configured ? 'success' : 'default'}>
              Gemini ({aiStatus?.providers.gemini.model || 'gemini-3.5-flash-lite'})
            </GlassBadge>
            <GlassBadge variant={aiStatus?.providers.openai.configured ? 'info' : 'default'}>
              Fallback OpenAI ({aiStatus?.providers.openai.model || 'gpt-4o-mini'})
            </GlassBadge>
          </div>
        </div>

        <p className="text-xs text-[var(--muted-foreground)]">
          Coba langsung format chat AI seperti di WhatsApp (cth. <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5">makan mie ayam 25rb cash</code>,{' '}
          <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5">saldo</code>,{' '}
          <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5">ringkasan</code>, atau{' '}
          <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5">batal</code>):
        </p>

        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <MessageSquare className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
            <GlassInput
              placeholder="Ketik pesan seperti di WA..."
              value={aiTestText}
              onChange={(e) => setAiTestText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && aiTestText.trim() && !simMutation.isPending) simMutation.mutate()
              }}
              className="pl-9"
            />
          </div>
          <GlassButton
            variant="primary"
            size="sm"
            disabled={!aiTestText.trim() || simMutation.isPending}
            onClick={() => simMutation.mutate()}
          >
            <Send className="h-4 w-4" />
            {simMutation.isPending ? 'Memproses...' : 'Kirim ke AI'}
          </GlassButton>
        </div>

        {aiTestReply && (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-xs whitespace-pre-wrap">
            {aiTestReply.reply}
          </div>
        )}
      </GlassCard>

      {/* Chilo Liquid Glass Appearance Studio */}
      <GlassCard className="p-5 space-y-6">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[var(--primary)]" />
          <h2 className="font-display text-base font-semibold">Chilo — Liquid Glass Appearance Studio</h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Theme Mode */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">Mode Tema</p>
            <div className="grid grid-cols-3 gap-2">
              {([
                { value: 'light', label: 'Light', icon: Sun },
                { value: 'dark', label: 'Dark', icon: Moon },
                { value: 'system', label: 'System', icon: Laptop },
              ] as Array<{ value: ThemeMode; label: string; icon: typeof Sun }>).map((m) => {
                const Icon = m.icon
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setTheme(m.value)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-xs font-medium cursor-pointer transition-all',
                      theme === m.value
                        ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--muted-foreground)]',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {m.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Glass Refraction */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">Refraksi Kaca (Glass Clarity)</p>
            <div className="grid grid-cols-3 gap-2">
              {(['subtle', 'balanced', 'frosted'] as GlassIntensity[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => updateAppearance({ glassIntensity: g })}
                  className={cn(
                    'rounded-2xl border py-2.5 text-xs font-medium capitalize cursor-pointer transition-all',
                    glassIntensity === g
                      ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--muted-foreground)]',
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Accent Color */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">Warna Aksen</p>
            <div className="flex flex-wrap gap-2">
              {ACCENT_PRESETS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => updateAppearance({ accentColor: a.value })}
                  title={a.label}
                  className="flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs cursor-pointer"
                  style={{
                    borderColor: accentColor === a.value ? a.swatch : 'var(--border-subtle)',
                    background: accentColor === a.value ? `${a.swatch}22` : 'var(--surface-subtle)',
                  }}
                >
                  <span className="h-3 w-3 rounded-full" style={{ background: a.swatch }} />
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Wallpapers */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              Preset Wallpaper HD & Foto Kustom (Tersimpan per Akun)
            </p>
            <input
              ref={wallpaperInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleWallpaperUpload}
            />
            <GlassButton variant="glass" size="sm" onClick={() => wallpaperInputRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" />
              Upload Foto Kustom
            </GlassButton>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
            {WALLPAPER_PRESETS.map((wp) => (
              <button
                key={wp.value}
                type="button"
                onClick={() => updateAppearance({ ambientBackdrop: wp.value })}
                className={cn(
                  'group relative overflow-hidden rounded-2xl border p-2 text-left transition-all cursor-pointer',
                  ambientBackdrop === wp.value
                    ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/40'
                    : 'border-[var(--border-subtle)]',
                )}
              >
                <div
                  className="mb-1.5 h-16 w-full rounded-xl bg-cover bg-center"
                  style={wp.image ? { backgroundImage: `url(${wp.image})` } : { background: wp.swatch || '#1e293b' }}
                />
                <p className="truncate text-xs font-semibold">{wp.label}</p>
              </button>
            ))}
            {customBackdropUrl && (
              <button
                type="button"
                onClick={() => updateAppearance({ ambientBackdrop: 'custom' })}
                className={cn(
                  'group relative overflow-hidden rounded-2xl border p-2 text-left transition-all cursor-pointer',
                  ambientBackdrop === 'custom'
                    ? 'border-[var(--primary)] ring-2 ring-[var(--primary)]/40'
                    : 'border-[var(--border-subtle)]',
                )}
              >
                <div
                  className="mb-1.5 h-16 w-full rounded-xl bg-cover bg-center"
                  style={{ backgroundImage: `url(${resolveMediaUrl(customBackdropUrl)})` }}
                />
                <p className="truncate text-xs font-semibold">Foto Kustom</p>
              </button>
            )}
          </div>
        </div>

        {/* Darkness Sliders + Density */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--muted-foreground)]">Backdrop Darkness (Dark)</span>
              <span className="font-mono">{backdropDimDark}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="85"
              value={backdropDimDark}
              onChange={(e) => updateAppearance({ backdropDimDark: Number(e.target.value) })}
              className="w-full accent-[var(--primary)]"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--muted-foreground)]">Backdrop Darkness (Light)</span>
              <span className="font-mono">{backdropDimLight}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="85"
              value={backdropDimLight}
              onChange={(e) => updateAppearance({ backdropDimLight: Number(e.target.value) })}
              className="w-full accent-[var(--primary)]"
            />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-[var(--muted-foreground)]">Kerapatan Tabel</p>
            <div className="grid grid-cols-2 gap-2">
              {(['comfortable', 'compact'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => updateAppearance({ density: d })}
                  className={cn(
                    'rounded-xl border py-1.5 text-xs font-medium capitalize cursor-pointer',
                    density === d
                      ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--muted-foreground)]',
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
        {/* Chilo Cat Companion Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/icons/chilo-mark.png" alt="Chilo" className="h-9 w-9 shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--foreground)]">Animasi Kucing Chilo di Bawah Layar</p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                Maskot kucing Chilo jalan-jalan, tidur, dan main koin di tepi bawah layar (bisa diklik untuk dielus).
              </p>
            </div>
          </div>
          <GlassButton
            variant={chiloPetEnabled ? 'primary' : 'glass'}
            size="sm"
            onClick={() => setChiloPetEnabled(!chiloPetEnabled)}
          >
            {chiloPetEnabled ? 'Aktif' : 'Nonaktif'}
          </GlassButton>
        </div>
      </GlassCard>
    </div>
  )
}
