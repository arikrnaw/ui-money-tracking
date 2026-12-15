export interface ApiMeta {
  request_id?: string
  page?: number
  limit?: number
  total?: number
  total_pages?: number
  summary?: Record<string, unknown>
}

export interface ApiEnvelope<T> {
  success: boolean
  data: T
  meta?: ApiMeta
}

export interface UserUIPreferences {
  theme?: 'light' | 'dark' | 'system'
  ambientBackdrop?: 'tahoe' | 'alpine' | 'silk' | 'prism' | 'minimal' | 'custom'
  accentColor?: 'blue' | 'emerald' | 'indigo' | 'violet' | 'amber' | 'rose'
  glassIntensity?: 'subtle' | 'balanced' | 'frosted'
  backdropDimLight?: number
  backdropDimDark?: number
  density?: 'comfortable' | 'compact'
  customBackdropUrl?: string | null
}

export type OAuthProvider = 'google'

export interface OAuthAccount {
  provider: OAuthProvider
  email?: string | null
  display_name?: string | null
  avatar_url?: string | null
  created_at: string
}

export interface OAuthProvidersStatus {
  google: { enabled: boolean }
}

export interface User {
  id: string
  email: string
  full_name: string
  avatar_url?: string | null
  default_currency: string
  locale: 'id' | 'en'
  whatsapp_phone?: string | null
  ui_preferences?: UserUIPreferences | null
  has_password?: boolean
  is_active: boolean
  last_login_at?: string | null
  created_at?: string
}

export type HouseholdRole = 'owner' | 'editor' | 'viewer'

export interface Household {
  id: string
  name: string
  base_currency: string
  monthly_cutoff_day: number
  whatsapp_group_id?: string | null
  owner_id: string
  role: HouseholdRole
  joined_at?: string
  created_at?: string
  members?: HouseholdMember[]
}

export interface HouseholdMember {
  id: string
  user_id: string
  email: string
  full_name: string
  avatar_url?: string | null
  role: HouseholdRole
  joined_at: string
}

export interface AuthResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: string
  user: User
  households: Household[]
}

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'credit_card' | 'investment' | 'savings'

export interface Wallet {
  id: string
  household_id: string
  name: string
  type: WalletType
  currency: string
  initial_balance: number
  current_balance: number
  icon: string
  color: string
  account_number_masked?: string | null
  include_in_net_worth: boolean
  is_archived: boolean
  created_at: string
}

export interface WalletSummary {
  net_worth: number
  total_assets: number
  total_liabilities: number
  wallet_count: number
  by_type: Record<string, number>
}

export type CategoryType = 'income' | 'expense'

export interface Category {
  id: string
  household_id: string
  parent_id?: string | null
  name: string
  type: CategoryType
  icon: string
  color: string
  sort_order: number
  is_system: boolean
}

export interface Tag {
  id: string
  household_id: string
  name: string
  color: string
}

export type TransactionType = 'income' | 'expense' | 'transfer'

export interface Transaction {
  id: string
  household_id: string
  wallet_id: string
  target_wallet_id?: string | null
  category_id?: string | null
  type: TransactionType
  amount: number
  admin_fee: number
  transaction_date: string
  title: string
  notes?: string | null
  merchant?: string | null
  receipt_url?: string | null
  has_receipt?: boolean
  wallet_name?: string
  wallet_color?: string
  target_wallet_name?: string | null
  category_name?: string | null
  category_icon?: string | null
  category_color?: string | null
  tags?: Array<{ id: string; name: string; color: string }>
  created_at?: string
}

export interface Budget {
  id: string
  household_id: string
  category_id?: string | null
  name?: string | null
  period_type: 'monthly' | 'weekly' | 'yearly'
  period_year: number
  period_month?: number | null
  amount_limit: number
  alert_threshold_pct: number
  rollover_enabled: boolean
  category_name?: string | null
  category_icon?: string | null
  category_color?: string | null
  spent_amount: number
  remaining_amount: number
  usage_pct: number
  status: 'safe' | 'warning' | 'exceeded'
}

export interface SavingGoal {
  id: string
  household_id: string
  linked_wallet_id?: string | null
  linked_wallet_name?: string | null
  name: string
  target_amount: number
  current_amount: number
  remaining_amount: number
  progress_pct: number
  target_date?: string | null
  icon: string
  color: string
  status: 'active' | 'completed' | 'paused'
  notes?: string | null
  contributions?: Array<{
    id: string
    type: 'deposit' | 'withdraw'
    amount: number
    wallet_name?: string | null
    contributed_at: string
    notes?: string | null
  }>
}

export interface Debt {
  id: string
  household_id: string
  type: 'payable' | 'receivable'
  person_name: string
  person_contact?: string | null
  title: string
  total_amount: number
  paid_amount: number
  remaining_amount: number
  progress_pct: number
  due_date?: string | null
  status: 'open' | 'partial' | 'settled' | 'overdue'
  notes?: string | null
  payments?: Array<{
    id: string
    amount: number
    wallet_name?: string | null
    paid_at: string
    notes?: string | null
  }>
}

export interface RecurringRule {
  id: string
  household_id: string
  wallet_id: string
  target_wallet_id?: string | null
  category_id?: string | null
  type: TransactionType
  title: string
  amount: number
  admin_fee: number
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
  interval_count: number
  start_date: string
  end_date?: string | null
  next_run_date: string
  auto_post: boolean
  is_active: boolean
  last_run_at?: string | null
  notes?: string | null
  wallet_name?: string
  target_wallet_name?: string | null
  category_name?: string | null
  category_color?: string | null
}

export interface AnalyticsOverview {
  period: { year: number; month: number }
  wallet_summary: WalletSummary
  cashflow: {
    income: number
    expense: number
    net_savings: number
    savings_rate_pct: number
  }
  debts_summary: {
    payable_remaining: number
    receivable_remaining: number
  }
  budget_summary: {
    period_year: number
    period_month: number
    total_limit: number
    total_spent: number
    total_remaining: number
    overall_pct: number
  }
  top_budgets: Budget[]
  upcoming_bills: Array<{
    id: string
    title: string
    type: TransactionType
    amount: number
    next_run_date: string
    frequency: string
    wallet_name?: string
    category_color?: string
  }>
  recent_transactions: Transaction[]
  active_goals: Array<{
    id: string
    name: string
    color: string
    icon: string
    target_amount: number
    current_amount: number
    progress_pct: number
  }>
}

export interface CashflowTrendItem {
  month: string
  income: number
  expense: number
  net: number
}

export interface CategoryBreakdownResponse {
  period: { year: number; month: number }
  type: CategoryType
  total: number
  items: Array<{
    category_id: string | null
    category_name: string
    category_color: string
    category_icon: string
    total: number
    tx_count: number
    share_pct: number
  }>
}

export interface AuditLog {
  id: string
  household_id: string
  actor_id?: string | null
  actor_name?: string | null
  actor_email?: string | null
  action: string
  entity_type: string
  entity_id?: string | null
  payload?: Record<string, unknown> | null
  created_at: string
}
