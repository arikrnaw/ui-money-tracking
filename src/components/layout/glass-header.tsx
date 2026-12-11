import { useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  Eye,
  EyeOff,
  Laptop,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  Plus,
  Settings,
  Sun,
} from 'lucide-react'
import { toast } from 'sonner'
import { resolveBreadcrumb } from '@/constants/navigation'
import { type ThemeMode } from '@/constants/wallpapers'
import { useUIStore } from '@/stores/ui.store'
import { useAuthStore } from '@/stores/auth.store'
import { useI18n } from '@/i18n'
import { authApi } from '@/services/api'
import { GlassButton } from '@/components/glass/glass-surfaces'
import { GlassAvatar } from '@/components/glass/glass-data-display'
import { WallpaperSwitcher } from './wallpaper-switcher'
import { LanguageSwitcher } from './language-switcher'
import { NotificationBell } from './notification-bell'
import {
  GlassDropdown,
  GlassDropdownContent,
  GlassDropdownItem,
  GlassDropdownLabel,
  GlassDropdownSeparator,
  GlassDropdownTrigger,
  GlassTooltip,
  GlassTooltipContent,
  GlassTooltipTrigger,
} from '@/components/glass/glass-overlays'

export function GlassHeader() {
  const location = useLocation()
  const navigate = useNavigate()
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const setMobileNavOpen = useUIStore((s) => s.setMobileNavOpen)
  const setQuickTxOpen = useUIStore((s) => s.setQuickTxOpen)
  const privacyMode = useUIStore((s) => s.privacyMode)
  const togglePrivacyMode = useUIStore((s) => s.togglePrivacyMode)
  const theme = useUIStore((s) => s.theme)
  const resolvedTheme = useUIStore((s) => s.resolvedTheme)
  const setTheme = useUIStore((s) => s.setTheme)

  const { user, refreshToken, clearSession } = useAuthStore()
  const { t } = useI18n()

  const crumb = resolveBreadcrumb(location.pathname)

  const handleThemeSelect = (next: ThemeMode) => {
    setTheme(next)
    const label = next === 'light' ? t('theme.light') : next === 'dark' ? t('theme.dark') : t('theme.system')
    toast.success(t('theme.switched', { theme: label }))
  }

  const handleTogglePrivacy = () => {
    const next = !privacyMode
    togglePrivacyMode()
    toast.info(next ? t('header.privacyOn') : t('header.privacyOff'))
  }

  const handleLogout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken)
    } catch {
      // ignore network error
    } finally {
      clearSession()
      toast.info(t('header.sessionEnded'))
      navigate('/login', { replace: true })
    }
  }

  return (
    <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6 lg:px-7 lg:pt-4">
      <div className="glass-header flex h-14 items-center justify-between gap-3 rounded-full px-3.5 sm:px-5">
        {/* Left: Sidebar Trigger + Breadcrumbs */}
        <div className="flex items-center gap-2.5 min-w-0">
          <GlassButton
            variant="ghost"
            size="icon-sm"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden"
          >
            <Menu className="h-4.5 w-4.5" />
          </GlassButton>

          <GlassButton
            variant="ghost"
            size="icon-sm"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar width"
            className="hidden lg:inline-flex"
          >
            <PanelLeft className="h-4 w-4" />
          </GlassButton>

          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
            <span className="hidden text-[var(--muted-foreground)] sm:inline whitespace-nowrap">
              {t(crumb.groupKey)}
            </span>
            <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-[var(--subtle-foreground)] sm:inline" />
            <span className="truncate font-medium text-[var(--foreground)]">{t(crumb.labelKey)}</span>
          </nav>
        </div>

        {/* Right: Quick Add, Privacy Eye, Language, Wallpaper, Theme, Profile */}
        <div className="flex items-center gap-2 shrink-0">
          <GlassButton
            variant="primary"
            size="sm"
            onClick={() => setQuickTxOpen(true)}
            className="rounded-full px-3.5"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{t('common.quickAdd')}</span>
          </GlassButton>

          <GlassTooltip delayDuration={120}>
            <GlassTooltipTrigger asChild>
              <GlassButton
                variant="glass"
                size="icon"
                onClick={handleTogglePrivacy}
                aria-label="Toggle privacy mode"
              >
                {privacyMode ? <EyeOff className="h-4 w-4 text-[var(--warning)]" /> : <Eye className="h-4 w-4" />}
              </GlassButton>
            </GlassTooltipTrigger>
            <GlassTooltipContent side="bottom">
              {privacyMode ? t('header.privacyOn') : t('cmd.togglePrivacy')}
            </GlassTooltipContent>
          </GlassTooltip>

          <NotificationBell />
          <LanguageSwitcher />
          <WallpaperSwitcher />

          <GlassDropdown>
            <GlassDropdownTrigger asChild>
              <GlassButton variant="glass" size="icon" aria-label={t('theme.appearance')}>
                {resolvedTheme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </GlassButton>
            </GlassDropdownTrigger>
            <GlassDropdownContent align="end">
              <GlassDropdownLabel>{t('theme.appearance')}</GlassDropdownLabel>
              <GlassDropdownItem onClick={() => handleThemeSelect('light')}>
                <Sun className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span className="flex-1">{t('theme.light')}</span>
                {theme === 'light' && <span className="text-xs font-medium text-[var(--primary)]">{t('common.active')}</span>}
              </GlassDropdownItem>
              <GlassDropdownItem onClick={() => handleThemeSelect('dark')}>
                <Moon className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span className="flex-1">{t('theme.dark')}</span>
                {theme === 'dark' && <span className="text-xs font-medium text-[var(--primary)]">{t('common.active')}</span>}
              </GlassDropdownItem>
              <GlassDropdownItem onClick={() => handleThemeSelect('system')}>
                <Laptop className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span className="flex-1">{t('theme.system')}</span>
                {theme === 'system' && <span className="text-xs font-medium text-[var(--primary)]">{t('common.active')}</span>}
              </GlassDropdownItem>
            </GlassDropdownContent>
          </GlassDropdown>

          <GlassDropdown>
            <GlassDropdownTrigger asChild>
              <button
                type="button"
                aria-label="Open profile menu"
                className="flex items-center gap-2 rounded-full p-0.5 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] cursor-pointer"
              >
                <GlassAvatar name={user?.full_name || 'User'} size="sm" />
              </button>
            </GlassDropdownTrigger>
            <GlassDropdownContent align="end" className="w-60">
              <div className="px-2.5 py-2">
                <p className="truncate text-sm font-semibold text-[var(--foreground)]">{user?.full_name || 'Pengguna'}</p>
                <p className="truncate text-xs text-[var(--muted-foreground)]">{user?.email || '—'}</p>
              </div>
              <GlassDropdownSeparator />
              <GlassDropdownItem onClick={() => navigate('/settings')}>
                <Settings className="h-4 w-4 text-[var(--muted-foreground)]" />
                <span className="flex-1">{t('header.accountSettings')}</span>
              </GlassDropdownItem>
              <GlassDropdownSeparator />
              <GlassDropdownItem destructive onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                {t('header.signOut')}
              </GlassDropdownItem>
            </GlassDropdownContent>
          </GlassDropdown>
        </div>
      </div>
    </header>
  )
}
