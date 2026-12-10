import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Eye, EyeOff, Laptop, Lock, Moon, Palette, Sun, User } from 'lucide-react'
import { toast } from 'sonner'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { getErrorMessage } from '@/lib/axios'
import { ACCENT_PRESETS, WALLPAPER_PRESETS, type GlassIntensity, type ThemeMode } from '@/constants/wallpapers'
import { PageHeader } from '@/components/shared/page-header'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { cn } from '@/lib/utils'

export function SettingsPage() {
  const { user, setUser } = useAuthStore()
  const {
    theme,
    setTheme,
    accentColor,
    glassIntensity,
    ambientBackdrop,
    backdropDimLight,
    backdropDimDark,
    density,
    privacyMode,
    togglePrivacyMode,
    updateAppearance,
  } = useUIStore()

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')

  const profileMutation = useMutation({
    mutationFn: () => authApi.updateProfile({ full_name: fullName.trim() }),
    onSuccess: (updated) => {
      setUser(updated)
      toast.success('Profil berhasil diperbarui.')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const passwordMutation = useMutation({
    mutationFn: () => authApi.changePassword({ current_password: currentPassword, new_password: newPassword }),
    onSuccess: () => {
      toast.success('Password berhasil diubah.')
      setCurrentPassword('')
      setNewPassword('')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pengaturan & Studio Tampilan Vitra"
        description="Kelola profil akun, keamanan password, privasi nominal, dan kustomisasi penuh Liquid Glass Vitra."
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
            <GlassInput
              type="password"
              placeholder="Password lama"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <GlassInput
              type="password"
              placeholder="Password baru (min 8 karakter)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <GlassButton
              variant="glass"
              size="sm"
              disabled={!currentPassword || newPassword.length < 8 || passwordMutation.isPending}
              onClick={() => passwordMutation.mutate()}
            >
              Ubah Password
            </GlassButton>
          </div>
        </GlassCard>
      </div>

      {/* Vitra Liquid Glass Appearance Studio */}
      <GlassCard className="p-5 space-y-6">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[var(--primary)]" />
          <h2 className="font-display text-base font-semibold">Vitra — Liquid Glass Appearance Studio</h2>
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
          <p className="text-xs font-medium text-[var(--muted-foreground)]">Preset Wallpaper HD</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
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
      </GlassCard>
    </div>
  )
}
