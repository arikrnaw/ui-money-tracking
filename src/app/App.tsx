import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'framer-motion'
import { Toaster } from 'sonner'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { authApi } from '@/services/api'
import { GlassTooltipProvider } from '@/components/glass/glass-overlays'
import { GlassErrorBoundary } from '@/components/shared/error-boundary'
import { SystemStatusGuard } from '@/components/shared/system-status-guard'
import { AppShell } from '@/components/layout/app-shell'
import { LoginPage } from '@/features/auth/LoginPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { TransactionsPage } from '@/features/transactions/TransactionsPage'
import { WalletsPage } from '@/features/wallets/WalletsPage'
import { BudgetsPage } from '@/features/budgets/BudgetsPage'
import { SavingGoalsPage } from '@/features/goals/SavingGoalsPage'
import { DebtsPage } from '@/features/debts/DebtsPage'
import { RecurringPage } from '@/features/recurring/RecurringPage'
import { AssistantPage } from '@/features/assistant/AssistantPage'
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage'
import { CategoriesPage } from '@/features/categories/CategoriesPage'
import { HouseholdPage } from '@/features/household/HouseholdPage'
import { SettingsPage } from '@/features/settings/SettingsPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
    },
  },
})

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.accessToken)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

export function App() {
  const resolvedTheme = useUIStore((s) => s.resolvedTheme)
  const syncSystemTheme = useUIStore((s) => s.syncSystemTheme)
  const setCommandMenuOpen = useUIStore((s) => s.setCommandMenuOpen)
  const hydrateFromUser = useUIStore((s) => s.hydrateFromUser)
  const accessToken = useAuthStore((s) => s.accessToken)
  const setUser = useAuthStore((s) => s.setUser)
  const setHouseholds = useAuthStore((s) => s.setHouseholds)

  useEffect(() => {
    if (!accessToken) return
    authApi
      .me()
      .then((res) => {
        setUser(res.user)
        if (res.households?.length) setHouseholds(res.households)
        hydrateFromUser(res.user.ui_preferences)
      })
      .catch(() => {
        // ignore startup sync error
      })
  }, [accessToken, setUser, setHouseholds, hydrateFromUser])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onMediaChange = () => syncSystemTheme()
    media.addEventListener('change', onMediaChange)

    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandMenuOpen(!useUIStore.getState().commandMenuOpen)
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      media.removeEventListener('change', onMediaChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [syncSystemTheme, setCommandMenuOpen])

  return (
    <MotionConfig reducedMotion="user">
      <GlassTooltipProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <GlassErrorBoundary>
              <SystemStatusGuard>
                <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/"
                  element={
                    <RequireAuth>
                      <AppShell />
                    </RequireAuth>
                  }
                >
                  <Route index element={<DashboardPage />} />
                  <Route path="transactions" element={<TransactionsPage />} />
                  <Route path="wallets" element={<WalletsPage />} />
                  <Route path="budgets" element={<BudgetsPage />} />
                  <Route path="goals" element={<SavingGoalsPage />} />
                  <Route path="debts" element={<DebtsPage />} />
                  <Route path="recurring" element={<RecurringPage />} />
                  <Route path="assistant" element={<AssistantPage />} />
                  <Route path="analytics" element={<AnalyticsPage />} />
                  <Route path="categories" element={<CategoriesPage />} />
                  <Route path="household" element={<HouseholdPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </SystemStatusGuard>
            </GlassErrorBoundary>
          </BrowserRouter>
          <Toaster
            theme={resolvedTheme}
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast:
                  'glass-overlay !rounded-xl !border-[var(--border-subtle)] !text-[var(--foreground)] !shadow-lg',
                description: '!text-[var(--muted-foreground)]',
              },
            }}
          />
        </QueryClientProvider>
      </GlassTooltipProvider>
    </MotionConfig>
  )
}
