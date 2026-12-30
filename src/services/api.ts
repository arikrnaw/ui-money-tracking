import { API_BASE_URL, apiClient } from '@/lib/axios'
import type {
  AnalyticsOverview,
  ApiEnvelope,
  AuditLog,
  AuthResponse,
  Budget,
  CashflowTrendItem,
  Category,
  CategoryBreakdownResponse,
  Debt,
  Household,
  OAuthAccount,
  OAuthProvider,
  OAuthProvidersStatus,
  RecurringRule,
  SavingGoal,
  Tag,
  Transaction,
  User,
  Wallet,
  WalletSummary,
} from '@/types/api'

export const authApi = {
  register: async (payload: { email: string; password: string; full_name: string; household_name?: string }) => {
    const res = await apiClient.post<ApiEnvelope<AuthResponse>>('/auth/register', payload)
    return res.data.data
  },
  login: async (payload: { email: string; password: string }) => {
    const res = await apiClient.post<ApiEnvelope<AuthResponse>>('/auth/login', payload)
    return res.data.data
  },
  logout: async (refresh_token?: string) => {
    await apiClient.post('/auth/logout', { refresh_token })
  },
  me: async () => {
    const res = await apiClient.get<ApiEnvelope<{ user: User; households: Household[] }>>('/auth/me')
    return res.data.data
  },
  updateProfile: async (
    payload: Partial<Pick<User, 'full_name' | 'default_currency' | 'locale' | 'whatsapp_phone' | 'ui_preferences'>>,
  ) => {
    const res = await apiClient.patch<ApiEnvelope<User>>('/auth/me', payload)
    return res.data.data
  },
  changePassword: async (payload: { current_password?: string; new_password: string }) => {
    const res = await apiClient.post<ApiEnvelope<{ changed: boolean }>>('/auth/change-password', payload)
    return res.data.data
  },
  oauthProviders: async () => {
    const res = await apiClient.get<ApiEnvelope<OAuthProvidersStatus>>('/auth/oauth/providers')
    return res.data.data
  },
  getOAuthStartUrl: (provider: OAuthProvider) => `${API_BASE_URL}/auth/oauth/${provider}/start`,
  oauthExchange: async (code: string) => {
    const res = await apiClient.post<
      ApiEnvelope<AuthResponse & { oauth_provider?: OAuthProvider; is_new_user?: boolean }>
    >('/auth/oauth/exchange', { code })
    return res.data.data
  },
  oauthAccounts: async () => {
    const res = await apiClient.get<ApiEnvelope<OAuthAccount[]>>('/auth/oauth/accounts')
    return res.data.data
  },
  oauthLinkUrl: async (provider: OAuthProvider) => {
    const res = await apiClient.post<ApiEnvelope<{ url: string }>>(`/auth/oauth/${provider}/link-url`)
    return res.data.data
  },
  oauthUnlink: async (provider: OAuthProvider) => {
    const res = await apiClient.delete<ApiEnvelope<{ unlinked: OAuthProvider; accounts: OAuthAccount[] }>>(
      `/auth/oauth/${provider}`,
    )
    return res.data.data
  },
}

export const householdsApi = {
  list: async () => {
    const res = await apiClient.get<ApiEnvelope<Household[]>>('/households')
    return res.data.data
  },
  detail: async (id: string) => {
    const res = await apiClient.get<ApiEnvelope<Household>>(`/households/${id}`)
    return res.data.data
  },
  create: async (payload: { name: string; base_currency?: string; monthly_cutoff_day?: number }) => {
    const res = await apiClient.post<ApiEnvelope<Household>>('/households', payload)
    return res.data.data
  },
  update: async (
    id: string,
    payload: { name?: string; base_currency?: string; monthly_cutoff_day?: number; whatsapp_group_id?: string | null },
  ) => {
    const res = await apiClient.patch<ApiEnvelope<Household>>(`/households/${id}`, payload)
    return res.data.data
  },
  inviteMember: async (id: string, payload: { email: string; role: 'owner' | 'editor' | 'viewer' }) => {
    const res = await apiClient.post(`/households/${id}/members`, payload)
    return res.data.data
  },
  updateMemberRole: async (id: string, memberId: string, role: 'owner' | 'editor' | 'viewer') => {
    const res = await apiClient.patch(`/households/${id}/members/${memberId}`, { role })
    return res.data.data
  },
  removeMember: async (id: string, memberId: string) => {
    const res = await apiClient.delete(`/households/${id}/members/${memberId}`)
    return res.data.data
  },
}

export const walletsApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const res = await apiClient.post<ApiEnvelope<Wallet[]>>('/wallets/list', body)
    return res.data
  },
  summary: async () => {
    const res = await apiClient.get<ApiEnvelope<WalletSummary>>('/wallets/summary')
    return res.data.data
  },
  create: async (payload: Partial<Wallet>) => {
    const res = await apiClient.post<ApiEnvelope<Wallet>>('/wallets', payload)
    return res.data.data
  },
  update: async (id: string, payload: Partial<Wallet>) => {
    const res = await apiClient.patch<ApiEnvelope<Wallet>>(`/wallets/${id}`, payload)
    return res.data.data
  },
  adjust: async (id: string, payload: { target_balance: number; notes?: string }) => {
    const res = await apiClient.post<ApiEnvelope<Wallet>>(`/wallets/${id}/adjust`, payload)
    return res.data.data
  },
  remove: async (id: string) => {
    const res = await apiClient.delete(`/wallets/${id}`)
    return res.data.data
  },
}

export const categoriesApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const res = await apiClient.post<ApiEnvelope<Category[]>>('/categories/list', { limit: 100, ...body })
    return res.data.data
  },
  create: async (payload: Partial<Category>) => {
    const res = await apiClient.post<ApiEnvelope<Category>>('/categories', payload)
    return res.data.data
  },
  update: async (id: string, payload: Partial<Category>) => {
    const res = await apiClient.patch<ApiEnvelope<Category>>(`/categories/${id}`, payload)
    return res.data.data
  },
  remove: async (id: string) => {
    const res = await apiClient.delete(`/categories/${id}`)
    return res.data.data
  },
}

export const tagsApi = {
  list: async () => {
    const res = await apiClient.get<ApiEnvelope<Tag[]>>('/tags')
    return res.data.data
  },
  create: async (payload: { name: string; color?: string }) => {
    const res = await apiClient.post<ApiEnvelope<Tag>>('/tags', payload)
    return res.data.data
  },
  remove: async (id: string) => {
    const res = await apiClient.delete(`/tags/${id}`)
    return res.data.data
  },
}

export const transactionsApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const res = await apiClient.post<ApiEnvelope<Transaction[]>>('/transactions/list', body)
    return res.data
  },
  detail: async (id: string) => {
    const res = await apiClient.get<ApiEnvelope<Transaction>>(`/transactions/${id}`)
    return res.data.data
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiEnvelope<Transaction>>('/transactions', payload)
    return res.data.data
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<ApiEnvelope<Transaction>>(`/transactions/${id}`, payload)
    return res.data.data
  },
  remove: async (id: string) => {
    const res = await apiClient.delete(`/transactions/${id}`)
    return res.data.data
  },
  exportCsv: async (body: Record<string, unknown> = {}) => {
    const res = await apiClient.post('/transactions/export', body, { responseType: 'blob' })
    return res.data as Blob
  },
}

export const budgetsApi = {
  list: async (body: { period_year: number; period_month: number; period_type?: string }) => {
    const res = await apiClient.post<ApiEnvelope<Budget[]>>('/budgets/list', body)
    return res.data
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiEnvelope<Budget>>('/budgets', payload)
    return res.data.data
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<ApiEnvelope<Budget>>(`/budgets/${id}`, payload)
    return res.data.data
  },
  remove: async (id: string) => {
    const res = await apiClient.delete(`/budgets/${id}`)
    return res.data.data
  },
  copyPrevious: async (payload: { target_year: number; target_month: number }) => {
    const res = await apiClient.post<ApiEnvelope<{ copied: number }>>('/budgets/copy-previous', payload)
    return res.data.data
  },
}

export const goalsApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const res = await apiClient.post<ApiEnvelope<SavingGoal[]>>('/saving-goals/list', body)
    return res.data
  },
  detail: async (id: string) => {
    const res = await apiClient.get<ApiEnvelope<SavingGoal>>(`/saving-goals/${id}`)
    return res.data.data
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiEnvelope<SavingGoal>>('/saving-goals', payload)
    return res.data.data
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<ApiEnvelope<SavingGoal>>(`/saving-goals/${id}`, payload)
    return res.data.data
  },
  contribute: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiEnvelope<SavingGoal>>(`/saving-goals/${id}/contribute`, payload)
    return res.data.data
  },
  remove: async (id: string) => {
    const res = await apiClient.delete(`/saving-goals/${id}`)
    return res.data.data
  },
}

export const debtsApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const res = await apiClient.post<ApiEnvelope<Debt[]>>('/debts/list', body)
    return res.data
  },
  detail: async (id: string) => {
    const res = await apiClient.get<ApiEnvelope<Debt>>(`/debts/${id}`)
    return res.data.data
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiEnvelope<Debt>>('/debts', payload)
    return res.data.data
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<ApiEnvelope<Debt>>(`/debts/${id}`, payload)
    return res.data.data
  },
  pay: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiEnvelope<Debt>>(`/debts/${id}/pay`, payload)
    return res.data.data
  },
  remove: async (id: string) => {
    const res = await apiClient.delete(`/debts/${id}`)
    return res.data.data
  },
}

export const recurringApi = {
  list: async (body: Record<string, unknown> = {}) => {
    const res = await apiClient.post<ApiEnvelope<RecurringRule[]>>('/recurring/list', body)
    return res.data
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiEnvelope<RecurringRule>>('/recurring', payload)
    return res.data.data
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.patch<ApiEnvelope<RecurringRule>>(`/recurring/${id}`, payload)
    return res.data.data
  },
  execute: async (id: string) => {
    const res = await apiClient.post(`/recurring/${id}/execute`)
    return res.data.data
  },
  remove: async (id: string) => {
    const res = await apiClient.delete(`/recurring/${id}`)
    return res.data.data
  },
}

export interface AnalyticsPeriodQuery {
  period?: 'month' | 'year' | 'rolling' | 'custom'
  year?: number
  month?: number
  months?: number
  date_from?: string
  date_to?: string
  wallet_id?: string
}

export interface AnalyticsPeriodTotals {
  income: number
  expense: number
  net: number
  savings_rate_pct: number
  income_count: number
  expense_count: number
  tx_count: number
}

export interface AnalyticsDeepDiveData {
  period: {
    mode: 'month' | 'year' | 'rolling' | 'custom'
    label: string
    previous_label: string
    start_date: string
    end_date: string
    wallet_id: string | null
  }
  comparison: {
    current: AnalyticsPeriodTotals
    previous: AnalyticsPeriodTotals
    delta: {
      income_diff: number
      income_pct: number | null
      expense_diff: number
      expense_pct: number | null
      net_diff: number
      net_pct: number | null
    }
  }
  behavior: {
    days_elapsed: number
    total_days: number
    avg_daily_expense: number
    avg_daily_income: number
    avg_expense_tx: number
    peak_expense_day: { date: string; total: number } | null
    is_current_month: boolean
    forecast: {
      remaining_days: number
      upcoming_recurring_count: number
      upcoming_recurring_expense: number
      projected_month_expense: number
      projected_with_recurring: number
    } | null
  }
  weekday_pattern: Array<{
    day_idx: number
    label: string
    total_expense: number
    tx_count: number
    avg_per_tx: number
  }>
  wallet_breakdown: Array<{
    wallet_id: string
    wallet_name: string
    wallet_type: string
    income: number
    expense: number
    transfer_out: number
    net: number
    tx_count: number
    expense_share_pct: number
  }>
  top_merchants: Array<{
    name: string
    total: number
    tx_count: number
    avg_amount: number
    share_pct: number
  }>
  category_comparison: Array<{
    category_id: string | null
    category_name: string
    category_color: string
    current_total: number
    previous_total: number
    diff: number
    diff_pct: number | null
    tx_count: number
    share_pct: number
  }>
  top_transactions: Array<{
    id: string
    type: 'income' | 'expense' | 'transfer'
    title: string
    amount: number
    date: string
    merchant: string | null
    wallet_name: string
    category_name: string
    category_color: string
  }>
}

export interface AnalyticsAiInsight {
  provider: string
  model: string
  generated_at: string
  health_score: number
  health_label: string
  headline: string
  highlights: string[]
  recommendations: string[]
}

export interface AnalyticsReportData {
  household_name: string
  currency: string
  generated_at: string
  period: {
    mode: 'month' | 'year' | 'rolling' | 'custom'
    year: number
    month: number | null
    months: number | null
    start_date?: string
    end_date?: string
  }
  summary: {
    total_income: number
    total_expense: number
    total_transfer: number
    net_cashflow: number
    savings_rate_pct: number
    transaction_count: number
    net_worth: number
  }
  comparison?: AnalyticsDeepDiveData['comparison']
  behavior?: AnalyticsDeepDiveData['behavior']
  wallet_breakdown?: AnalyticsDeepDiveData['wallet_breakdown']
  top_merchants?: AnalyticsDeepDiveData['top_merchants']
  weekday_pattern?: AnalyticsDeepDiveData['weekday_pattern']
  expense_breakdown: Array<{
    category_name: string
    category_color: string
    total: number
    tx_count: number
    share_pct: number
  }>
  income_breakdown: Array<{
    category_name: string
    category_color: string
    total: number
    tx_count: number
    share_pct: number
  }>
  transactions: Array<{
    id: string
    date: string
    type: 'income' | 'expense' | 'transfer'
    title: string
    wallet_name: string
    target_wallet_name: string | null
    category_name: string
    amount: number
    admin_fee: number
    merchant: string
    notes: string
  }>
}

export const analyticsApi = {
  availableYears: async () => {
    const res = await apiClient.get<ApiEnvelope<number[]>>('/analytics/available-years')
    return res.data.data
  },
  overview: async (params?: { year?: number; month?: number }) => {
    const res = await apiClient.get<ApiEnvelope<AnalyticsOverview>>('/analytics/overview', { params })
    return res.data.data
  },
  cashflowTrend: async (input: number | AnalyticsPeriodQuery = 6) => {
    const params = typeof input === 'number' ? { period: 'rolling', months: input } : input
    const res = await apiClient.get<ApiEnvelope<Array<CashflowTrendItem & { label?: string }>>>(
      '/analytics/cashflow-trend',
      { params },
    )
    return res.data.data
  },
  categoryBreakdown: async (params?: AnalyticsPeriodQuery & { type?: 'income' | 'expense' }) => {
    const res = await apiClient.get<ApiEnvelope<CategoryBreakdownResponse>>('/analytics/category-breakdown', {
      params,
    })
    return res.data.data
  },
  deepDive: async (params?: AnalyticsPeriodQuery) => {
    const res = await apiClient.get<ApiEnvelope<AnalyticsDeepDiveData>>('/analytics/deep-dive', { params })
    return res.data.data
  },
  aiInsight: async (params?: AnalyticsPeriodQuery) => {
    const res = await apiClient.post<ApiEnvelope<AnalyticsAiInsight>>('/analytics/ai-insight', params || {}, {
      timeout: 60000,
    })
    return res.data.data
  },
  reportData: async (params?: AnalyticsPeriodQuery) => {
    const res = await apiClient.get<ApiEnvelope<AnalyticsReportData>>('/analytics/report-data', { params })
    return res.data.data
  },
}

export const auditLogsApi = {
  list: async (body: { page?: number; limit?: number } = {}) => {
    const res = await apiClient.post<ApiEnvelope<AuditLog[]>>('/audit-logs/list', body)
    return res.data
  },
}

export interface AiProviderMaskedStatus {
  configured: boolean
  masked_key: string | null
  model: string
}

export interface AiScopeConfig {
  configured: boolean
  primary_provider: 'gemini' | 'openai'
  gemini: AiProviderMaskedStatus
  openai: AiProviderMaskedStatus
  updated_at: string | null
}

export interface AiHouseholdScopeConfig extends AiScopeConfig {
  id: string
  name: string
  can_edit: boolean
}

export interface AiStatusResponse {
  active_source: 'household' | 'user' | 'ai_hub' | 'server' | 'none'
  ai_hub?: {
    enabled: boolean
    url?: string | null
    fallback_legacy: boolean
  }
  server_fallback_enabled: boolean
  server_has_key: boolean
  primary_provider: 'gemini' | 'openai'
  fallback_order: string[]
  providers: {
    gemini: { configured: boolean; model: string }
    openai: { configured: boolean; model: string }
  }
  user_config: AiScopeConfig
  household_config: AiHouseholdScopeConfig | null
}

export interface AiConfigPatchPayload {
  scope: 'user' | 'household'
  primary_provider?: 'gemini' | 'openai'
  gemini_api_key?: string | null
  gemini_model?: string | null
  clear_gemini_key?: boolean
  openai_api_key?: string | null
  openai_model?: string | null
  clear_openai_key?: boolean
}

export interface AiPendingDraftSummary {
  id: string
  index: number
  title: string
  amount: number
  type: 'income' | 'expense' | 'transfer'
  wallet_name: string
  transaction_date: string | null
  item_count: number
  photo_count: number
}

export const aiApi = {
  status: async () => {
    const res = await apiClient.get<ApiEnvelope<AiStatusResponse>>('/ai/status')
    return res.data.data
  },
  updateConfig: async (payload: AiConfigPatchPayload) => {
    const res = await apiClient.patch<ApiEnvelope<AiStatusResponse>>('/ai/config', payload)
    return res.data.data
  },
  testConfig: async (payload: {
    scope?: 'user' | 'household' | 'effective'
    primary_provider?: 'gemini' | 'openai'
    gemini_api_key?: string
    gemini_model?: string
    openai_api_key?: string
    openai_model?: string
  }) => {
    const res = await apiClient.post<
      ApiEnvelope<{
        ok: boolean
        provider: string
        model: string
        latency_ms: number
        fallback_used: boolean
      }>
    >('/ai/config/test', payload)
    return res.data.data
  },
  simulateWhatsapp: async (text: string) => {
    const res = await apiClient.post<
      ApiEnvelope<{
        provider: string
        created_transaction_ids: string[]
        reply: string
        has_pending_draft?: boolean
      }>
    >('/webhooks/whatsapp/simulate', { text })
    return res.data.data
  },
  chatHistory: async () => {
    const res = await apiClient.get<
      ApiEnvelope<{
        messages: Array<{
          id: string
          direction: 'in' | 'out'
          body: string
          ai_provider: string | null
          created_transaction_ids: string[] | null
          created_at: string
        }>
        has_pending_draft: boolean
        pending_drafts?: AiPendingDraftSummary[]
      }>
    >('/ai/chat/history')
    return res.data.data
  },
  clearChatHistory: async () => {
    const res = await apiClient.delete<ApiEnvelope<{ cleared: boolean }>>('/ai/chat/history')
    return res.data.data
  },
  chat: async (payload: {
    text?: string
    images?: Array<{ base64: string; mime_type: string }>
    draft_id?: string
  }) => {
    const res = await apiClient.post<
      ApiEnvelope<{
        provider: string
        created_transaction_ids: string[]
        reply: string
        has_pending_draft: boolean
        pending_drafts?: AiPendingDraftSummary[]
      }>
    >('/ai/chat', payload, { timeout: 60000 })
    return res.data.data
  },
}

export interface NotificationPreferences {
  budget_alerts: boolean
  recurring_reminders: boolean
  debt_reminders: boolean
  auto_post_confirm: boolean
  weekly_summary: boolean
  monthly_summary: boolean
  login_alerts: boolean
  activity_logs: boolean
}

export interface NotificationSettingsResponse {
  preferences: NotificationPreferences
  whatsapp_ready: boolean
  target_count: number
  target_mode: 'group' | 'personal'
  recent_logs: Array<{
    id: string
    notif_type: string
    chat_id: string
    message_preview: string | null
    sent_at: string
  }>
}

export interface NotificationItem {
  id: string
  notif_type: string
  title: string | null
  severity: 'info' | 'success' | 'warning' | 'danger'
  action_url: string | null
  message_preview: string | null
  is_read: boolean
  read_at: string | null
  sent_at: string
  sent_via_whatsapp: boolean
}

export interface NotificationInboxResponse {
  unread_count: number
  items: NotificationItem[]
}

export interface PushDeviceItem {
  id: string
  endpoint: string
  device_label: string | null
  created_at: string
  updated_at: string
}

export interface PushStatusResponse {
  configured: boolean
  vapid_public_key: string | null
  subscribed_count: number
  devices: PushDeviceItem[]
}

export const notificationsApi = {
  list: async (limit = 25) => {
    const res = await apiClient.get<ApiEnvelope<NotificationInboxResponse>>('/notifications', {
      params: { limit },
    })
    return res.data.data
  },
  markRead: async (id: string) => {
    const res = await apiClient.post<ApiEnvelope<{ id: string; is_read: boolean }>>(`/notifications/${id}/read`)
    return res.data.data
  },
  markAllRead: async () => {
    const res = await apiClient.post<ApiEnvelope<{ marked_count: number }>>('/notifications/read-all')
    return res.data.data
  },
  remove: async (id: string) => {
    const res = await apiClient.delete<ApiEnvelope<{ deleted: boolean }>>(`/notifications/${id}`)
    return res.data.data
  },
  getSettings: async () => {
    const res = await apiClient.get<ApiEnvelope<NotificationSettingsResponse>>('/notifications/settings')
    return res.data.data
  },
  updateSettings: async (patch: Partial<NotificationPreferences>) => {
    const res = await apiClient.patch<ApiEnvelope<NotificationSettingsResponse>>('/notifications/settings', patch)
    return res.data.data
  },
  sendTest: async (kind: 'ping' | 'recap' = 'recap') => {
    const res = await apiClient.post<
      ApiEnvelope<{
        sent: boolean
        saved_in_app: boolean
        sent_whatsapp: boolean
        delivered_count: number
        sent_push?: boolean
        push_delivered_count?: number
      }>
    >('/notifications/test', { kind })
    return res.data.data
  },
  pushStatus: async () => {
    const res = await apiClient.get<ApiEnvelope<PushStatusResponse>>('/notifications/push/status')
    return res.data.data
  },
  pushSubscribe: async (payload: {
    endpoint: string
    keys: { p256dh: string; auth: string }
    device_label?: string
  }) => {
    const res = await apiClient.post<ApiEnvelope<PushStatusResponse>>('/notifications/push/subscribe', payload)
    return res.data.data
  },
  pushUnsubscribe: async (payload: { endpoint?: string; id?: string }) => {
    const res = await apiClient.post<ApiEnvelope<PushStatusResponse>>('/notifications/push/unsubscribe', payload)
    return res.data.data
  },
  pushTest: async () => {
    const res = await apiClient.post<
      ApiEnvelope<{ sent: boolean; sent_count: number; total_targets: number; removed_expired: number }>
    >('/notifications/push/test')
    return res.data.data
  },
}

export interface SystemRuntimeStatus {
  app_name: string
  env: string
  server_time: string
  maintenance_mode: {
    enabled: boolean
    message: string
  }
  announcement: {
    enabled: boolean
    level: 'info' | 'warning' | 'danger'
    title: string
    message: string
  }
  feature_flags: {
    registration_enabled: boolean
    google_oauth_enabled: boolean
    ai_chat_enabled: boolean
    whatsapp_bot_enabled: boolean
    web_push_enabled: boolean
  }
}

export const systemApi = {
  status: async () => {
    const res = await apiClient.get<ApiEnvelope<SystemRuntimeStatus>>('/system/status')
    return res.data.data
  },
}

export interface ReminderItem {
  id: string
  household_id: string
  title: string
  notes: string | null
  remind_at: string
  repeat_type: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'
  target_channel: 'personal' | 'group' | 'both'
  status: 'pending' | 'sent' | 'done' | 'cancelled'
  last_sent_at: string | null
  created_by_name?: string | null
  created_at: string
}

export interface ShoppingItem {
  id: string
  household_id: string
  name: string
  quantity: string | null
  category: string
  estimated_price: number | null
  notes: string | null
  is_checked: boolean
  checked_at: string | null
  created_by_name?: string | null
  checked_by_name?: string | null
  created_at: string
}

export interface ShoppingListResponse {
  items: ShoppingItem[]
  summary: {
    total: number
    unchecked: number
    checked: number
    estimated_remaining: number
  }
}

export const assistantApi = {
  listReminders: async (status?: string) => {
    const res = await apiClient.get<ApiEnvelope<ReminderItem[]>>('/assistant/reminders', {
      params: status ? { status } : undefined,
    })
    return res.data.data
  },
  createReminder: async (payload: {
    title: string
    remind_at: string
    repeat_type?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'
    target_channel?: 'personal' | 'group' | 'both'
    notes?: string | null
  }) => {
    const res = await apiClient.post<ApiEnvelope<ReminderItem>>('/assistant/reminders', payload)
    return res.data.data
  },
  updateReminder: async (
    id: string,
    payload: Partial<{
      title: string
      remind_at: string
      repeat_type: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'
      status: 'pending' | 'sent' | 'done' | 'cancelled'
      notes: string | null
    }>,
  ) => {
    const res = await apiClient.patch<ApiEnvelope<ReminderItem>>(`/assistant/reminders/${id}`, payload)
    return res.data.data
  },
  deleteReminder: async (id: string) => {
    const res = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/assistant/reminders/${id}`)
    return res.data.data
  },
  listShopping: async () => {
    const res = await apiClient.get<ApiEnvelope<ShoppingListResponse>>('/assistant/shopping')
    return res.data.data
  },
  addShopping: async (payload: {
    name: string
    quantity?: string | null
    category?: string
    estimated_price?: number | null
    notes?: string | null
  }) => {
    const res = await apiClient.post<ApiEnvelope<ShoppingItem[]>>('/assistant/shopping', payload)
    return res.data.data
  },
  updateShopping: async (
    id: string,
    payload: Partial<{
      name: string
      quantity: string | null
      category: string
      estimated_price: number | null
      is_checked: boolean
      notes: string | null
    }>,
  ) => {
    const res = await apiClient.patch<ApiEnvelope<ShoppingItem>>(`/assistant/shopping/${id}`, payload)
    return res.data.data
  },
  deleteShopping: async (id: string) => {
    const res = await apiClient.delete<ApiEnvelope<{ id: string; deleted: boolean }>>(`/assistant/shopping/${id}`)
    return res.data.data
  },
  clearCheckedShopping: async () => {
    const res = await apiClient.post<ApiEnvelope<{ cleared: number }>>('/assistant/shopping/clear-checked')
    return res.data.data
  },
}

export interface ShortcutStatusResponse {
  configured: boolean
  token_prefix: string | null
  created_at: string | null
  endpoint_url: string
}

export const shortcutsApi = {
  status: async () => {
    const res = await apiClient.get<ApiEnvelope<ShortcutStatusResponse>>('/shortcuts/status')
    return res.data.data
  },
  generateToken: async () => {
    const res = await apiClient.post<ApiEnvelope<ShortcutStatusResponse & { token: string }>>('/shortcuts/token')
    return res.data.data
  },
  revokeToken: async () => {
    const res = await apiClient.delete<ApiEnvelope<{ revoked: boolean }>>('/shortcuts/token')
    return res.data.data
  },
  testQuickLog: async (token: string, text: string) => {
    const res = await apiClient.post<
      ApiEnvelope<{ reply: string; spoken_reply: string; created_transaction_ids: string[] }>
    >('/shortcuts/quick-log', { text }, { headers: { 'X-Shortcut-Token': token } })
    return res.data.data
  },
}
