import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowRight, Lock, Mail, User, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { getErrorMessage } from '@/lib/axios'
import { TahoeBackdrop } from '@/components/layout/tahoe-backdrop'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { cn } from '@/lib/utils'

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.46a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.55-5.15 3.55-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.09A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l4-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.63l4 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [householdName, setHouseholdName] = useState('')
  const [oauthExchanging, setOauthExchanging] = useState(false)
  const handledOAuthRef = useRef(false)

  const { data: oauthProviders } = useQuery({
    queryKey: ['auth', 'oauth-providers'],
    queryFn: () => authApi.oauthProviders(),
    staleTime: 5 * 60 * 1000,
  })

  useEffect(() => {
    if (handledOAuthRef.current) return
    const params = new URLSearchParams(window.location.search)
    const oauthCode = params.get('oauth_code')
    const oauthError = params.get('oauth_error')

    if (!oauthCode && !oauthError) return
    handledOAuthRef.current = true
    window.history.replaceState({}, document.title, window.location.pathname)

    if (oauthError) {
      toast.error(oauthError)
      return
    }

    if (oauthCode) {
      setOauthExchanging(true)
      authApi
        .oauthExchange(oauthCode)
        .then((data) => {
          setSession({
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
            user: data.user,
            households: data.households || [],
          })
          useUIStore.getState().hydrateFromUser(data.user.ui_preferences)
          toast.success(
            data.is_new_user
              ? `Akun berhasil dibuat! Selamat datang, ${data.user.full_name}.`
              : `Selamat datang kembali, ${data.user.full_name}!`,
          )
          navigate('/', { replace: true })
        })
        .catch((err) => {
          toast.error(getErrorMessage(err, 'Gagal menyelesaikan login OAuth.'))
          setOauthExchanging(false)
        })
    }
  }, [navigate, setSession])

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
      useUIStore.getState().hydrateFromUser(data.user.ui_preferences)
      toast.success(mode === 'register' ? 'Akun berhasil dibuat! Selamat datang.' : `Selamat datang, ${data.user.full_name}!`)
      navigate('/', { replace: true })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate()
  }

  const showGoogle = Boolean(oauthProviders?.google.enabled)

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
          {oauthExchanging ? (
            <div className="py-10 text-center space-y-2">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
              <p className="text-sm font-medium">Menyelesaikan autentikasi akun...</p>
            </div>
          ) : (
            <>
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

              {showGoogle && (
                <div className="mb-5 space-y-2.5">
                  <GlassButton
                    type="button"
                    variant="glass"
                    className="w-full h-10.5 justify-center gap-2.5 font-medium"
                    onClick={() => {
                      window.location.href = authApi.getOAuthStartUrl('google')
                    }}
                  >
                    <GoogleIcon className="h-4.5 w-4.5 shrink-0" />
                    Lanjutkan dengan Google
                  </GlassButton>

                  <div className="relative py-1.5">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-[var(--border-subtle)]" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="rounded-full bg-[var(--surface-solid)] px-3 py-0.5 text-[11px] text-[var(--muted-foreground)]">
                        atau dengan email
                      </span>
                    </div>
                  </div>
                </div>
              )}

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
                      placeholder="nama@email.com"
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
            </>
          )}
        </GlassCard>
      </div>
    </div>
  )
}
