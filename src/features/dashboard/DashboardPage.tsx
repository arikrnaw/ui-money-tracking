import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarClock,
  HandCoins,
  PieChart as PieIcon,
  Plus,
  ReceiptText,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { analyticsApi } from '@/services/api'
import { useUIStore } from '@/stores/ui.store'
import { formatCurrency, formatMonthLabel, formatShortDate } from '@/lib/format'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { ReceiptViewerDialog } from '@/components/shared/receipt-viewer-dialog'
import { GlassButton, GlassCard } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassChart, GlassSkeleton } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

export function DashboardPage() {
  const setQuickTxOpen = useUIStore((s) => s.setQuickTxOpen)
  const locale = useUIStore((s) => s.locale)
  const privacyMode = useUIStore((s) => s.privacyMode)
  const [viewingReceiptTxId, setViewingReceiptTxId] = useState<string | null>(null)

  const { data: overview, isLoading } = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: () => analyticsApi.overview(),
  })

  const { data: trend = [] } = useQuery({
    queryKey: ['analytics', 'trend', 6],
    queryFn: () => analyticsApi.cashflowTrend(6),
  })

  const { data: breakdown } = useQuery({
    queryKey: ['analytics', 'breakdown', 'expense'],
    queryFn: () => analyticsApi.categoryBreakdown({ type: 'expense' }),
  })

  if (isLoading || !overview) {
    return (
      <div className="space-y-5">
        <GlassSkeleton className="h-24 w-full rounded-[24px]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <GlassSkeleton key={i} className="h-32 rounded-[22px]" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <GlassSkeleton className="h-80 rounded-[22px] lg:col-span-2" />
          <GlassSkeleton className="h-80 rounded-[22px]" />
        </div>
      </div>
    )
  }

  const { wallet_summary, cashflow, debts_summary, top_budgets, upcoming_bills, recent_transactions, active_goals } =
    overview

  const chartData = trend.map((item) => ({
    ...item,
    label: formatMonthLabel(item.month, locale),
  }))

  return (
    <div className="space-y-5">
      <PageHeader
        meta={`Periode ${overview.period.month}/${overview.period.year}`}
        title="Ringkasan Keuangan"
        description="Pantau kekayaan bersih, arus kas bulanan, batas anggaran, target tabungan, dan tagihan rutin secara real-time."
        actions={
          <>
            <Link to="/transactions">
              <GlassButton variant="glass" size="sm">
                <ArrowLeftRight className="h-4 w-4" />
                Semua Transaksi
              </GlassButton>
            </Link>
            <GlassButton variant="primary" size="sm" onClick={() => setQuickTxOpen(true)}>
              <Plus className="h-4 w-4" />
              Catat Transaksi
            </GlassButton>
          </>
        }
      />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)]">Total Kekayaan Bersih</p>
              <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--foreground)]">
                <MoneyAmount amount={wallet_summary.net_worth} />
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)]">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            {wallet_summary.wallet_count} dompet aktif · Aset{' '}
            <MoneyAmount amount={wallet_summary.total_assets} compact />
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)]">Pemasukan Bulan Ini</p>
              <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--success)]">
                <MoneyAmount amount={cashflow.income} />
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--success-surface)] text-[var(--success)]">
              <ArrowDownLeft className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            Savings rate:{' '}
            <span className="font-semibold text-[var(--foreground)]">{cashflow.savings_rate_pct}%</span>
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)]">Pengeluaran Bulan Ini</p>
              <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[var(--danger)]">
                <MoneyAmount amount={cashflow.expense} />
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--danger-surface)] text-[var(--danger)]">
              <ArrowUpRight className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            Arus kas bersih:{' '}
            <MoneyAmount amount={cashflow.net_savings} signed colored className="font-semibold" />
          </p>
        </GlassCard>

        <GlassCard className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--muted-foreground)]">Sisa Hutang / Piutang</p>
              <p className="mt-2 font-display text-xl font-bold tracking-tight text-[var(--foreground)]">
                <MoneyAmount amount={debts_summary.payable_remaining} />
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--warning-surface)] text-[var(--warning)]">
              <HandCoins className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            Piutang belum diterima:{' '}
            <MoneyAmount amount={debts_summary.receivable_remaining} className="font-semibold text-[var(--success)]" />
          </p>
        </GlassCard>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassChart
          title="Tren Arus Kas (6 Bulan)"
          description="Perbandingan pemasukan vs pengeluaran bulanan"
          className="lg:col-span-2"
          action={
            <Link to="/analytics" className="text-xs font-medium text-[var(--primary)] hover:underline">
              Detail Analitik →
            </Link>
          }
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (privacyMode ? '••' : formatCurrency(Number(v), 'IDR', true))}
                />
                <Tooltip
                  formatter={(value) => (privacyMode ? 'Rp •••••••' : formatCurrency(Number(value)))}
                  contentStyle={{
                    background: 'var(--surface-solid)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '14px',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="income" name="Pemasukan" stroke="#10b981" strokeWidth={2.5} fill="url(#incomeGrad)" />
                <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="#f43f5e" strokeWidth={2.5} fill="url(#expenseGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassChart>

        <GlassChart
          title="Distribusi Pengeluaran"
          description="Kategori pengeluaran bulan ini"
          action={<PieIcon className="h-4 w-4 text-[var(--muted-foreground)]" />}
        >
          {breakdown && breakdown.items.length > 0 ? (
            <div className="space-y-3">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown.items.slice(0, 6)}
                      dataKey="total"
                      nameKey="category_name"
                      innerRadius={45}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {breakdown.items.slice(0, 6).map((entry, idx) => (
                        <Cell key={entry.category_id || idx} fill={entry.category_color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => (privacyMode ? 'Rp •••••••' : formatCurrency(Number(val)))}
                      contentStyle={{
                        background: 'var(--surface-solid)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5">
                {breakdown.items.slice(0, 4).map((item, idx) => (
                  <div key={item.category_id || idx} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 truncate">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.category_color }} />
                      <span className="truncate text-[var(--foreground)]">{item.category_name}</span>
                    </span>
                    <span className="font-medium tabular-nums text-[var(--muted-foreground)]">{item.share_pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-56 items-center justify-center text-xs text-[var(--muted-foreground)]">
              Belum ada pengeluaran bulan ini.
            </div>
          )}
        </GlassChart>
      </div>

      {/* Budgets, Goals & Upcoming Bills */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold">Status Anggaran</h2>
            <Link to="/budgets" className="text-xs font-medium text-[var(--primary)] hover:underline">
              Kelola
            </Link>
          </div>
          {top_budgets.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">Belum ada anggaran bulan ini.</p>
          ) : (
            <div className="space-y-3.5">
              {top_budgets.map((b) => (
                <div key={b.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium truncate">{b.category_name || b.name || 'Budget Umum'}</span>
                    <span className="tabular-nums text-[var(--muted-foreground)]">{b.usage_pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        b.status === 'exceeded'
                          ? 'bg-[var(--danger)]'
                          : b.status === 'warning'
                            ? 'bg-[var(--warning)]'
                            : 'bg-[var(--success)]',
                      )}
                      style={{ width: `${Math.min(100, b.usage_pct)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[var(--muted-foreground)]">
                    <MoneyAmount amount={b.spent_amount} />
                    <span>
                      dari <MoneyAmount amount={b.amount_limit} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold flex items-center gap-1.5">
              <Target className="h-4 w-4 text-[var(--primary)]" />
              Target Tabungan
            </h2>
            <Link to="/goals" className="text-xs font-medium text-[var(--primary)] hover:underline">
              Lihat Semua
            </Link>
          </div>
          {active_goals.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">Belum ada target tabungan aktif.</p>
          ) : (
            <div className="space-y-3.5">
              {active_goals.map((g) => (
                <div key={g.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium truncate">{g.name}</span>
                    <span className="font-semibold tabular-nums" style={{ color: g.color }}>
                      {g.progress_pct}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, g.progress_pct)}%`, background: g.color }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[var(--muted-foreground)]">
                    <MoneyAmount amount={g.current_amount} />
                    <MoneyAmount amount={g.target_amount} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4 text-[var(--primary)]" />
              Tagihan & Jadwal Rutin
            </h2>
            <Link to="/recurring" className="text-xs font-medium text-[var(--primary)] hover:underline">
              Kelola
            </Link>
          </div>
          {upcoming_bills.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">Tidak ada jadwal rutin aktif.</p>
          ) : (
            <div className="space-y-2.5">
              {upcoming_bills.map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--foreground)]">{bill.title}</p>
                    <p className="text-[11px] text-[var(--muted-foreground)]">
                      {formatShortDate(bill.next_run_date, locale)} · {bill.wallet_name}
                    </p>
                  </div>
                  <MoneyAmount
                    amount={bill.type === 'expense' ? -bill.amount : bill.amount}
                    signed
                    colored
                    className="shrink-0 text-xs font-semibold"
                  />
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Recent Transactions */}
      <GlassCard className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold">Transaksi Terbaru</h2>
            <p className="text-xs text-[var(--muted-foreground)]">8 catatan mutasi terakhir pada buku kas aktif</p>
          </div>
          <Link to="/transactions" className="text-xs font-medium text-[var(--primary)] hover:underline">
            Lihat Semua →
          </Link>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {recent_transactions.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                    tx.type === 'income'
                      ? 'bg-[var(--success-surface)] text-[var(--success)]'
                      : tx.type === 'expense'
                        ? 'bg-[var(--danger-surface)] text-[var(--danger)]'
                        : 'bg-[var(--primary)]/15 text-[var(--primary)]',
                  )}
                >
                  {tx.type === 'income' ? (
                    <ArrowDownLeft className="h-4 w-4" />
                  ) : tx.type === 'expense' ? (
                    <ArrowUpRight className="h-4 w-4" />
                  ) : (
                    <TrendingUp className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--foreground)]">{tx.title}</p>
                  <p className="truncate text-xs text-[var(--muted-foreground)]">
                    {tx.category_name || (tx.type === 'transfer' ? `Transfer → ${tx.target_wallet_name}` : 'Umum')} ·{' '}
                    {tx.wallet_name} · {formatShortDate(tx.transaction_date, locale)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {tx.has_receipt && (
                  <GlassButton
                    variant="ghost"
                    size="icon-sm"
                    title="Lihat Foto Struk"
                    onClick={() => setViewingReceiptTxId(tx.id)}
                  >
                    <ReceiptText className="h-3.5 w-3.5 text-[var(--primary)]" />
                  </GlassButton>
                )}
                <GlassBadge variant={tx.type === 'income' ? 'success' : tx.type === 'expense' ? 'danger' : 'info'}>
                  {tx.type}
                </GlassBadge>
                <MoneyAmount
                  amount={tx.type === 'expense' ? -tx.amount : tx.amount}
                  signed={tx.type !== 'transfer'}
                  colored={tx.type !== 'transfer'}
                  className="text-sm font-semibold"
                />
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <ReceiptViewerDialog
        transactionId={viewingReceiptTxId}
        onOpenChange={(open) => !open && setViewingReceiptTxId(null)}
      />
    </div>
  )
}
