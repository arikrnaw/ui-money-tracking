import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, Lock, Mail, Sparkles, User, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { getErrorMessage } from '@/lib/axios'
import { TahoeBackdrop } from '@/components/layout/tahoe-backdrop'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { cn } from '@/lib/utils'

export function LoginPage() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('demo@moneytracking.local')
  const [password, setPassword] = useState('Demo1234!')
  const [fullName, setFullName] = useState('')
  const [householdName, setHouseholdName] = useState('')

  const mutation = useMutation({
    mutationFn: async () => {
      if (mode === 'register') {
        return authApi.register({
          email: email.trim(),
          password,
          full_name: fullName.trim(),
          household_name: householdName.trim() || undefined,
        })
      }
      return authApi.login({ email: email.trim(), password })
    },
    onSuccess: (data) => {
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        user: data.user,
        households: data.households || [],
      })
      toast.success(mode === 'register' ? 'Akun berhasil dibuat! Selamat datang.' : `Selamat datang, ${data.user.full_name}!`)
      navigate('/', { replace: true })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate()
  }

  return (
    <div className="liquid-canvas relative flex min-h-screen w-full items-center justify-center p-4 text-[var(--foreground)]">
      <TahoeBackdrop />
      <div className="relative z-10 w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#10b981] to-[#047857] text-white shadow-[0_12px_30px_rgba(5,150,105,0.45),inset_0_1px_0_rgba(255,255,255,0.4)]">
            <Wallet className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Vitra Money</h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Personal & Family Finance — Liquid Glass Edition
          </p>
        </div>

        <GlassCard className="p-6 sm:p-7">
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1">
            {(['login', 'register'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={cn(
                  'rounded-xl py-2 text-xs font-semibold transition-all cursor-pointer',
                  mode === tab
                    ? 'glass-surface text-[var(--foreground)] shadow-sm'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                )}
              >
                {tab === 'login' ? 'Masuk' : 'Daftar Akun Baru'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--muted-foreground)]">Nama Lengkap</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                    <GlassInput
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ari Pratama"
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--muted-foreground)]">Nama Buku Kas (Opsional)</label>
                  <GlassInput
                    value={householdName}
                    onChange={(e) => setHouseholdName(e.target.value)}
                    placeholder="cth. Keuangan Keluarga Ari"
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <GlassInput
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="demo@moneytracking.local"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <GlassInput
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9"
                />
              </div>
            </div>

            <GlassButton type="submit" variant="primary" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? 'Memproses...' : mode === 'login' ? 'Masuk ke Dashboard' : 'Buat Akun & Mulai'}
              <ArrowRight className="h-4 w-4" />
            </GlassButton>
          </form>

          {mode === 'login' && (
            <div className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--muted-foreground)]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--foreground)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                  Akun Demo (Seed)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('demo@moneytracking.local')
                    setPassword('Demo1234!')
                  }}
                  className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Isi Otomatis
                </button>
              </div>
              <p className="mt-1 font-mono text-[11px]">demo@moneytracking.local / Demo1234!</p>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}
