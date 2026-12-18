import type { LucideIcon } from 'lucide-react'
import {
  ArrowLeftRight,
  BarChart3,
  CalendarClock,
  HandCoins,
  LayoutDashboard,
  ListChecks,
  PieChart,
  Settings,
  Tags,
  Target,
  Users,
  Wallet,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string
  labelKey: string
  descriptionKey: string
  icon: LucideIcon
}

export interface NavGroup {
  title: string
  titleKey: string
  items: NavItem[]
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    titleKey: 'nav.groupOverview',
    items: [
      {
        path: '/',
        label: 'Dashboard',
        labelKey: 'nav.dashboard',
        descriptionKey: 'nav.dashboardDesc',
        icon: LayoutDashboard,
      },
      {
        path: '/transactions',
        label: 'Transactions',
        labelKey: 'nav.transactions',
        descriptionKey: 'nav.transactionsDesc',
        icon: ArrowLeftRight,
      },
      {
        path: '/wallets',
        label: 'Wallets',
        labelKey: 'nav.wallets',
        descriptionKey: 'nav.walletsDesc',
        icon: Wallet,
      },
    ],
  },
  {
    title: 'Planning',
    titleKey: 'nav.groupPlanning',
    items: [
      {
        path: '/budgets',
        label: 'Budgets',
        labelKey: 'nav.budgets',
        descriptionKey: 'nav.budgetsDesc',
        icon: PieChart,
      },
      {
        path: '/goals',
        label: 'Saving Goals',
        labelKey: 'nav.goals',
        descriptionKey: 'nav.goalsDesc',
        icon: Target,
      },
      {
        path: '/debts',
        label: 'Debts',
        labelKey: 'nav.debts',
        descriptionKey: 'nav.debtsDesc',
        icon: HandCoins,
      },
      {
        path: '/recurring',
        label: 'Recurring',
        labelKey: 'nav.recurring',
        descriptionKey: 'nav.recurringDesc',
        icon: CalendarClock,
      },
      {
        path: '/assistant',
        label: 'Pengingat & Belanja',
        labelKey: 'nav.assistant',
        descriptionKey: 'nav.assistantDesc',
        icon: ListChecks,
      },
    ],
  },
  {
    title: 'Insights & Family',
    titleKey: 'nav.groupManage',
    items: [
      {
        path: '/analytics',
        label: 'Analytics',
        labelKey: 'nav.analytics',
        descriptionKey: 'nav.analyticsDesc',
        icon: BarChart3,
      },
      {
        path: '/categories',
        label: 'Categories',
        labelKey: 'nav.categories',
        descriptionKey: 'nav.categoriesDesc',
        icon: Tags,
      },
      {
        path: '/household',
        label: 'Family',
        labelKey: 'nav.household',
        descriptionKey: 'nav.householdDesc',
        icon: Users,
      },
      {
        path: '/settings',
        label: 'Settings',
        labelKey: 'nav.settings',
        descriptionKey: 'nav.settingsDesc',
        icon: Settings,
      },
    ],
  },
]

export const ALL_NAV_ITEMS: NavItem[] = NAVIGATION_GROUPS.flatMap((g) => g.items)

export function resolveBreadcrumb(pathname: string): { groupKey: string; labelKey: string } {
  for (const group of NAVIGATION_GROUPS) {
    for (const item of group.items) {
      if (item.path === '/' ? pathname === '/' : pathname.startsWith(item.path)) {
        return { groupKey: group.titleKey, labelKey: item.labelKey }
      }
    }
  }
  return { groupKey: 'nav.groupOverview', labelKey: 'nav.dashboard' }
}
