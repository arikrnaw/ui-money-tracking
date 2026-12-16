import { useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Flame,
  Loader2,
  Sparkles,
  Store,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  analyticsApi,
  transactionsApi,
  walletsApi,
  type AnalyticsAiInsight,
  type AnalyticsPeriodQuery,
} from '@/services/api'
import { useUIStore } from '@/stores/ui.store'
import { formatCurrency, formatMonthLabel, formatShortDate } from '@/lib/format'
import { getErrorMessage } from '@/lib/axios'
import { exportReportToExcel, exportReportToPdf } from '@/lib/report-export'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { GlassSheet } from '@/components/shared/glass-sheet'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassChart } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

const MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

type PeriodMode = 'month' | 'year' | 'rolling6' | 'rolling12' | 'custom'

interface DrilldownState {
  title: string
  subtitle: string
  categoryId?: string | null
  search?: string
  type?: 'income' | 'expense'
}

function DeltaPill({
  pct,
  diff,
  invertColor = false,
  previousLabel,
}: {
  pct: number | null | undefined
  diff: number | undefined
  invertColor?: boolean
  previousLabel?: string
}) {
  if (diff === undefined || (diff === 0 && pct === 0)) {
    return (
      <span className="text-[11px] text-[var(--muted-foreground)]">
        Sama dengan {previousLabel || 'periode lalu'}
      </span>
    )
  }
  const isUp = diff > 0
  const isPositiveOutcome = invertColor ? !isUp : isUp
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-[11px] font-medium',
        isPositiveOutcome ? 'text-[var(--success)]' : 'text-[var(--danger)]',
      )}
    >
      {isUp ? <ArrowUpRight className="h-3.5 w-3.5 shrink-0" /> : <ArrowDownRight className="h-3.5 w-3.5 shrink-0" />}
      {pct !== null && pct !== undefined ? `${isUp ? '+' : ''}${pct}%` : isUp ? 'Baru' : '-100%'}
      <span className="text-[var(--muted-foreground)] font-normal ml-0.5">
        vs {previousLabel || 'lalu'}
      </span>
    </span>
  )
}

export function AnalyticsPage() {
  const now = new Date()
  const locale = useUIStore((s) => s.locale)
  const privacyMode = useUIStore((s) => s.privacyMode)

  const defaultTodayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const defaultMonthStartIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`

  const [periodMode, setPeriodMode] = useState<PeriodMode>('month')
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [customFrom, setCustomFrom] = useState(defaultMonthStartIso)
  const [customTo, setCustomTo] = useState(defaultTodayIso)
  const [selectedWalletId, setSelectedWalletId] = useState('')
  const [breakdownType, setBreakdownType] = useState<'expense' | 'income'>('expense')
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)
  const [drilldown, setDrilldown] = useState<DrilldownState | null>(null)
  const [aiInsight, setAiInsight] = useState<AnalyticsAiInsight | null>(null)

  const { data: availableYears } = useQuery({
    queryKey: ['analytics', 'available-years'],
    queryFn: () => analyticsApi.availableYears(),
  })

  const { data: walletsRes } = useQuery({
    queryKey: ['wallets'],
    queryFn: () => walletsApi.list({ include_archived: false }),
  })
  const wallets = walletsRes?.data || []

  const yearOptions = availableYears?.length
    ? availableYears
    : [now.getFullYear() + 1, now.getFullYear(), now.getFullYear() - 1]

  const apiPeriod: 'month' | 'year' | 'rolling' | 'custom' =
    periodMode === 'month'
      ? 'month'
      : periodMode === 'year'
        ? 'year'
        : periodMode === 'custom'
          ? 'custom'
          : 'rolling'
  const rollingMonths = periodMode === 'rolling12' ? 12 : 6

  const queryParams: AnalyticsPeriodQuery = useMemo(
    () => ({
      period: apiPeriod,
      year,
      month,
      months: rollingMonths,
      ...(apiPeriod === 'custom' ? { date_from: customFrom, date_to: customTo } : {}),
      ...(selectedWalletId ? { wallet_id: selectedWalletId } : {}),
    }),
    [apiPeriod, year, month, rollingMonths, customFrom, customTo, selectedWalletId],
  )

  const { data: trend = [] } = useQuery({
    queryKey: ['analytics', 'trend', queryParams],
    queryFn: () => analyticsApi.cashflowTrend(queryParams),
  })

  const { data: breakdown } = useQuery({
    queryKey: ['analytics', 'breakdown', queryParams, breakdownType],
    queryFn: () =>
      analyticsApi.categoryBreakdown({
        ...queryParams,
        type: breakdownType,
      }),
  })

  const { data: deepDive } = useQuery({
    queryKey: ['analytics', 'deep-dive', queryParams],
    queryFn: () => analyticsApi.deepDive(queryParams),
  })

  const { data: drilldownRes, isLoading: drilldownLoading } = useQuery({
    queryKey: ['analytics', 'drilldown', drilldown, deepDive?.period.start_date, deepDive?.period.end_date, selectedWalletId],
    queryFn: () =>
      transactionsApi.list({
        page: 1,
        limit: 50,
        type: drilldown?.type,
        category_id: drilldown?.categoryId || undefined,
        search: drilldown?.search || undefined,
        wallet_id: selectedWalletId || undefined,
        date_from: deepDive?.period.start_date,
        date_to: deepDive?.period.end_date,
      }),
    enabled: Boolean(drilldown && deepDive?.period.start_date),
  })

  const aiInsightMutation = useMutation({
    mutationFn: () => analyticsApi.aiInsight(queryParams),
    onSuccess: (res) => {
      setAiInsight(res)
      toast.success('Evaluasi keuangan AI selesai!')
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Gagal menganalisis laporan dengan AI.')),
  })

  const selectedWalletName = wallets.find((w) => w.id === selectedWalletId)?.name
  const periodLabel =
    periodMode === 'month'
      ? `${MONTHS[month - 1]} ${year}`
      : periodMode === 'year'
        ? `Tahun ${year}`
        : periodMode === 'custom'
          ? `${customFrom} s/d ${customTo}`
          : `${rollingMonths} Bulan Terakhir`

  const fullPeriodLabel = selectedWalletName ? `${periodLabel} · ${selectedWalletName}` : periodLabel

  const isDailySeries = apiPeriod === 'month' || (apiPeriod === 'custom' && trend.length > 0 && trend[0].month.length === 10)
  const chartData = trend.map((item) => ({
    ...item,
    label: isDailySeries ? item.label || item.month.slice(-2) : formatMonthLabel(item.month, locale),
  }))

  const totalIncome = deepDive?.comparison.current.income ?? trend.reduce((acc, i) => acc + i.income, 0)
  const totalExpense = deepDive?.comparison.current.expense ?? trend.reduce((acc, i) => acc + i.expense, 0)
  const totalNet = deepDive?.comparison.current.net ?? (totalIncome - totalExpense)
  const savingsRate = deepDive?.comparison.current.savings_rate_pct ?? (totalIncome > 0 ? Number(((totalNet / totalIncome) * 100).toFixed(1)) : 0)

  const catComparisonMap = useMemo(() => {
    const map = new Map<string, { diff_pct: number | null; diff: number; previous_total: number }>()
    ;(deepDive?.category_comparison || []).forEach((c) => {
      map.set(c.category_id || '__none__', {
        diff_pct: c.diff_pct,
        diff: c.diff,
        previous_total: c.previous_total,
      })
    })
    return map
  }, [deepDive?.category_comparison])

  const peakWeekday = useMemo(() => {
    const list = deepDive?.weekday_pattern || []
    if (!list.length) return null
    const best = list.reduce((a, b) => (b.total_expense > a.total_expense ? b : a), list[0])
    return best.total_expense > 0 ? best : null
  }, [deepDive?.weekday_pattern])

  const stepPeriod = (delta: -1 | 1) => {
    setAiInsight(null)
    if (periodMode === 'year') {
      setYear((y) => y + delta)
      return
    }
    if (periodMode === 'month') {
      const next = month + delta
      if (next < 1) {
        setMonth(12)
        setYear((y) => y - 1)
      } else if (next > 12) {
        setMonth(1)
        setYear((y) => y + 1)
      } else {
        setMonth(next)
      }
    }
  }

  const handleExport = async (format: 'pdf' | 'excel') => {
    try {
      setExporting(format)
      const report = await analyticsApi.reportData(queryParams)
      if (format === 'excel') {
        exportReportToExcel(report, chartData, fullPeriodLabel)
        toast.success(`Laporan Excel (${fullPeriodLabel}) berhasil diunduh!`)
      } else {
        exportReportToPdf(report, chartData, fullPeriodLabel)
        toast.success(`Preview cetak / simpan PDF (${fullPeriodLabel}) siap!`)
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengekspor laporan.'))
    } finally {
      setExporting(null)
    }
  }

  const healthVariant = (score: number): 'success' | 'warning' | 'danger' => {
    if (score >= 70) return 'success'
    if (score >= 50) return 'warning'
    return 'danger'
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analitik & Laporan"
        description="Analisis mendalam pemasukan, pengeluaran, perbandingan periode, pola harian, dompet, merchant, hingga evaluasi AI."
        actions={
          <>
            <GlassButton
              variant="glass"
              size="sm"
              disabled={aiInsightMutation.isPending}
              onClick={() => aiInsightMutation.mutate()}
            >
              {aiInsightMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
              ) : (
                <Sparkles className="h-4 w-4 text-[var(--primary)]" />
              )}
              {aiInsightMutation.isPending ? 'Menganalisis...' : 'Evaluasi AI'}
            </GlassButton>
            <GlassButton
              variant="glass"
              size="sm"
              disabled={exporting !== null}
              onClick={() => handleExport('excel')}
            >
              <FileSpreadsheet className="h-4 w-4 text-[var(--success)]" />
              {exporting === 'excel' ? 'Menyiapkan...' : 'Excel'}
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              disabled={exporting !== null}
              onClick={() => handleExport('pdf')}
            >
              <FileText className="h-4 w-4" />
              {exporting === 'pdf' ? 'Menyiapkan...' : 'PDF'}
            </GlassButton>
          </>
        }
      />

      {/* Unified Period & Wallet Filter Bar */}
      <GlassCard padding="sm" className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'month', label: 'Per Bulan' },
                { id: 'year', label: 'Per Tahun' },
                { id: 'rolling6', label: '6 Bulan' },
                { id: 'rolling12', label: '12 Bulan' },
                { id: 'custom', label: 'Rentang Kustom' },
              ] as Array<{ id: PeriodMode; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPeriodMode(tab.id)
                  setAiInsight(null)
                }}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  periodMode === tab.id
                    ? 'bg-[var(--primary)] text-white shadow-sm'
                    : 'glass-input text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(periodMode === 'month' || periodMode === 'year') && (
              <>
                <GlassButton
                  variant="glass"
                  size="icon-sm"
                  aria-label="Periode sebelumnya"
                  onClick={() => stepPeriod(-1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </GlassButton>

                {periodMode === 'month' && (
                  <select
                    aria-label="Pilih bulan"
                    value={month}
                    onChange={(e) => {
                      setMonth(Number(e.target.value))
                      setAiInsight(null)
                    }}
                    className="glass-input h-9.5 rounded-xl px-3 text-xs text-[var(--foreground)]"
                  >
                    {MONTHS.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  aria-label="Pilih tahun"
                  value={year}
                  onChange={(e) => {
                    setYear(Number(e.target.value))
                    setAiInsight(null)
                  }}
                  className="glass-input h-9.5 rounded-xl px-3 text-xs text-[var(--foreground)]"
                >
                  {(yearOptions.includes(year) ? yearOptions : [year, ...yearOptions].sort((a, b) => b - a)).map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>

                <GlassButton
                  variant="glass"
                  size="icon-sm"
                  aria-label="Periode berikutnya"
                  onClick={() => stepPeriod(1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </GlassButton>
              </>
            )}

            {periodMode === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <GlassInput
                  type="date"
                  aria-label="Tanggal mulai"
                  value={customFrom}
                  onChange={(e) => {
                    setCustomFrom(e.target.value)
                    setAiInsight(null)
                  }}
                  className="h-9.5 w-[150px] text-xs"
                />
                <span className="text-xs text-[var(--muted-foreground)]">s/d</span>
                <GlassInput
                  type="date"
                  aria-label="Tanggal akhir"
                  value={customTo}
                  onChange={(e) => {
                    setCustomTo(e.target.value)
                    setAiInsight(null)
                  }}
                  className="h-9.5 w-[150px] text-xs"
                />
              </div>
            )}

            {(periodMode === 'rolling6' || periodMode === 'rolling12') && (
              <div className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] px-1">
                <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
                <span>{periodLabel}</span>
              </div>
            )}

            {/* Wallet Filter */}
            <select
              aria-label="Filter dompet"
              value={selectedWalletId}
              onChange={(e) => {
                setSelectedWalletId(e.target.value)
                setAiInsight(null)
              }}
              className="glass-input h-9.5 rounded-xl px-3 text-xs text-[var(--foreground)]"
            >
              <option value="">Semua Dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* AI Financial Evaluation Card (when triggered) */}
      {aiInsight && (
        <GlassCard className="border-[var(--primary)]/35 bg-[var(--primary)]/6 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--primary)]/18 text-[var(--primary)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base font-semibold">Evaluasi Keuangan AI — {fullPeriodLabel}</h2>
                  <GlassBadge variant={healthVariant(aiInsight.health_score)}>
                    Skor {aiInsight.health_score}/100 · {aiInsight.health_label}
                  </GlassBadge>
                </div>
                <p className="text-xs text-[var(--foreground)] font-medium">{aiInsight.headline}</p>
              </div>
            </div>
            <GlassButton variant="ghost" size="sm" onClick={() => setAiInsight(null)} className="text-xs">
              Tutup
            </GlassButton>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-solid)]/80 p-3.5 space-y-2">
              <p className="text-xs font-semibold text-[var(--foreground)]">📊 Temuan Utama</p>
              <ul className="space-y-1.5 text-xs text-[var(--muted-foreground)]">
                {aiInsight.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-solid)]/80 p-3.5 space-y-2">
              <p className="text-xs font-semibold text-[var(--foreground)]">💡 Rekomendasi Konkret</p>
              <ul className="space-y-1.5 text-xs text-[var(--muted-foreground)]">
                {aiInsight.recommendations.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--success)]" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </GlassCard>
      )}

      {/* KPI Summary Cards + Period Comparison + Burn Rate / Forecast */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="p-5 space-y-1.5">
          <p className="text-xs text-[var(--muted-foreground)]">Pemasukan ({periodLabel})</p>
          <p className="font-display text-2xl font-bold text-[var(--success)]">
            <MoneyAmount amount={totalIncome} />
          </p>
          <DeltaPill
            pct={deepDive?.comparison.delta.income_pct}
            diff={deepDive?.comparison.delta.income_diff}
            previousLabel={deepDive?.period.previous_label}
          />
        </GlassCard>

        <GlassCard className="p-5 space-y-1.5">
          <p className="text-xs text-[var(--muted-foreground)]">Pengeluaran ({periodLabel})</p>
          <p className="font-display text-2xl font-bold text-[var(--danger)]">
            <MoneyAmount amount={totalExpense} />
          </p>
          <DeltaPill
            pct={deepDive?.comparison.delta.expense_pct}
            diff={deepDive?.comparison.delta.expense_diff}
            invertColor
            previousLabel={deepDive?.period.previous_label}
          />
        </GlassCard>

        <GlassCard className="p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[var(--muted-foreground)]">Surplus / Defisit</p>
            {totalIncome > 0 && (
              <GlassBadge variant={savingsRate >= 0 ? 'success' : 'danger'} showIcon={false}>
                Rasio {savingsRate >= 0 ? '+' : ''}
                {savingsRate}%
              </GlassBadge>
            )}
          </div>
          <p className="font-display text-2xl font-bold">
            <MoneyAmount amount={totalNet} signed colored />
          </p>
          <DeltaPill
            pct={deepDive?.comparison.delta.net_pct}
            diff={deepDive?.comparison.delta.net_diff}
            previousLabel={deepDive?.period.previous_label}
          />
        </GlassCard>

        <GlassCard className="p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[var(--muted-foreground)]">Rata-Rata / Hari (Burn Rate)</p>
            <Flame className="h-4 w-4 text-[var(--warning)]" />
          </div>
          <p className="font-display text-2xl font-bold text-[var(--foreground)]">
            <MoneyAmount amount={deepDive?.behavior.avg_daily_expense || 0} />
          </p>
          {deepDive?.behavior.forecast ? (
            <p className="text-[11px] text-[var(--muted-foreground)]">
              Proyeksi akhir bulan:{' '}
              <span className="font-semibold text-[var(--foreground)]">
                <MoneyAmount amount={deepDive.behavior.forecast.projected_with_recurring} />
              </span>
              {deepDive.behavior.forecast.upcoming_recurring_count > 0 && (
                <span> (+{deepDive.behavior.forecast.upcoming_recurring_count} tagihan rutin)</span>
              )}
            </p>
          ) : deepDive?.behavior.peak_expense_day ? (
            <p className="text-[11px] text-[var(--muted-foreground)]">
              Hari terboros: <span className="font-semibold text-[var(--foreground)]">{deepDive.behavior.peak_expense_day.date}</span> (
              <MoneyAmount amount={deepDive.behavior.peak_expense_day.total} />)
            </p>
          ) : (
            <p className="text-[11px] text-[var(--muted-foreground)]">
              Rata-rata per transaksi: <MoneyAmount amount={deepDive?.behavior.avg_expense_tx || 0} />
            </p>
          )}
        </GlassCard>
      </div>

      {/* Cashflow Bar Chart */}
      <GlassChart
        title={
          isDailySeries
            ? `Arus Kas Harian — ${fullPeriodLabel}`
            : `Arus Kas Bulanan — ${fullPeriodLabel}`
        }
        description={
          isDailySeries
            ? 'Pemasukan vs Pengeluaran per tanggal di periode terpilih'
            : 'Pemasukan vs Pengeluaran per bulan'
        }
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => (privacyMode ? '••' : formatCurrency(Number(v), 'IDR', true))}
              />
              <Tooltip
                labelFormatter={(lbl) => (periodMode === 'month' ? `Tanggal ${lbl} ${periodLabel}` : String(lbl))}
                formatter={(value) => (privacyMode ? 'Rp •••••••' : formatCurrency(Number(value)))}
                contentStyle={{
                  background: 'var(--surface-solid)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '14px',
                  fontSize: '12px',
                }}
              />
              <Legend />
              <Bar dataKey="income" name="Pemasukan" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expense" name="Pengeluaran" fill="#f43f5e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassChart>

      {/* Row 1: Category Breakdown (Drill-Down) + Weekday Spending Pattern */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <GlassCard className="p-5 space-y-4 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold">Breakdown per Kategori</h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                Klik kategori untuk melihat daftar transaksinya · Total <MoneyAmount amount={breakdown?.total || 0} />
              </p>
            </div>
            <select
              aria-label="Tipe breakdown kategori"
              value={breakdownType}
              onChange={(e) => setBreakdownType(e.target.value as 'expense' | 'income')}
              className="glass-input h-9.5 rounded-xl px-3 text-xs text-[var(--foreground)]"
            >
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
          </div>

          {breakdown && breakdown.items.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 items-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown.items}
                      dataKey="total"
                      nameKey="category_name"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {breakdown.items.map((item, idx) => (
                        <Cell key={item.category_id || idx} fill={item.category_color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => (privacyMode ? 'Rp •••••••' : formatCurrency(Number(val)))}
                      contentStyle={{
                        background: 'var(--surface-solid)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '14px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {breakdown.items.map((item, idx) => {
                  const cmp = breakdownType === 'expense' ? catComparisonMap.get(item.category_id || '__none__') : null
                  return (
                    <button
                      key={item.category_id || idx}
                      type="button"
                      onClick={() =>
                        setDrilldown({
                          title: item.category_name,
                          subtitle: `${breakdownType === 'expense' ? 'Pengeluaran' : 'Pemasukan'} · ${fullPeriodLabel}`,
                          categoryId: item.category_id,
                          type: breakdownType,
                        })
                      }
                      className="w-full rounded-xl p-2 -mx-1 text-left transition-colors hover:bg-[var(--surface-subtle)] cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="flex items-center gap-2 font-medium min-w-0">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.category_color }} />
                          <span className="truncate">{item.category_name}</span>
                          <span className="text-[var(--muted-foreground)] shrink-0">({item.tx_count}x)</span>
                        </span>
                        <span className="font-semibold tabular-nums shrink-0">
                          <MoneyAmount amount={item.total} /> · {item.share_pct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${item.share_pct}%`, background: item.category_color }}
                        />
                      </div>
                      {cmp && cmp.diff !== 0 && (
                        <div className="flex justify-end">
                          <span
                            className={cn(
                              'text-[10px] font-medium',
                              cmp.diff > 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]',
                            )}
                          >
                            {cmp.diff > 0 ? '▲' : '▼'}{' '}
                            {cmp.diff_pct !== null ? `${Math.abs(cmp.diff_pct)}%` : 'Baru'} vs {deepDive?.period.previous_label}
                          </span>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <p className="py-10 text-center text-xs text-[var(--muted-foreground)]">
              Belum ada data {breakdownType === 'expense' ? 'pengeluaran' : 'pemasukan'} pada periode {fullPeriodLabel}.
            </p>
          )}
        </GlassCard>

        {/* Weekday Spending Pattern */}
        <GlassCard className="p-5 space-y-4 xl:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold">Pola Pengeluaran per Hari</h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                {peakWeekday
                  ? `Paling aktif belanja di hari ${peakWeekday.label} (${peakWeekday.tx_count}x)`
                  : 'Distribusi pengeluaran Senin s/d Minggu'}
              </p>
            </div>
            <TrendingUp className="h-4 w-4 text-[var(--primary)] shrink-0" />
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deepDive?.weekday_pattern || []} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (privacyMode ? '••' : formatCurrency(Number(v), 'IDR', true))}
                />
                <Tooltip
                  formatter={(val) => (privacyMode ? 'Rp •••••••' : formatCurrency(Number(val)))}
                  labelFormatter={(lbl) => `Hari ${lbl}`}
                  contentStyle={{
                    background: 'var(--surface-solid)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '14px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total_expense" name="Total Pengeluaran" radius={[8, 8, 0, 0]}>
                  {(deepDive?.weekday_pattern || []).map((entry) => (
                    <Cell
                      key={entry.day_idx}
                      fill={
                        peakWeekday && entry.day_idx === peakWeekday.day_idx
                          ? '#f43f5e'
                          : entry.day_idx >= 6
                            ? '#f59e0b'
                            : '#10b981'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {deepDive?.behavior.peak_expense_day && (
            <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs">
              <span className="text-[var(--muted-foreground)]">Tanggal paling boros</span>
              <span className="font-semibold text-[var(--foreground)]">
                {formatShortDate(deepDive.behavior.peak_expense_day.date, locale)} ·{' '}
                <MoneyAmount amount={deepDive.behavior.peak_expense_day.total} />
              </span>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Row 2: Per Wallet Breakdown + Top Merchants */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold">Breakdown per Dompet / Rekening</h2>
              <p className="text-xs text-[var(--muted-foreground)]">Arus masuk &amp; keluar tiap dompet pada {periodLabel}</p>
            </div>
            <WalletIcon className="h-4 w-4 text-[var(--primary)] shrink-0" />
          </div>

          {deepDive && deepDive.wallet_breakdown.length > 0 ? (
            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {deepDive.wallet_breakdown.map((w) => (
                <div
                  key={w.wallet_id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--foreground)]">{w.wallet_name}</p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        {w.tx_count} transaksi · Porsi pengeluaran {w.expense_share_pct}%
                      </p>
                    </div>
                    <span className="text-xs font-bold tabular-nums shrink-0">
                      <MoneyAmount amount={w.net} signed colored />
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-[var(--success)]">
                      Masuk: <MoneyAmount amount={w.income} />
                    </span>
                    <span className="text-[var(--danger)]">
                      Keluar: <MoneyAmount amount={w.expense} />
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-solid)]">
                    <div
                      className="h-full rounded-full bg-[var(--primary)]"
                      style={{ width: `${Math.min(100, w.expense_share_pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-[var(--muted-foreground)]">Belum ada aktivitas dompet pada periode ini.</p>
          )}
        </GlassCard>

        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold">Top Merchant / Pengeluaran Terbesar</h2>
              <p className="text-xs text-[var(--muted-foreground)]">Klik merchant untuk melihat rincian transaksinya</p>
            </div>
            <Store className="h-4 w-4 text-[var(--primary)] shrink-0" />
          </div>

          {deepDive && deepDive.top_merchants.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)] max-h-[340px] overflow-y-auto pr-1">
              {deepDive.top_merchants.map((m, idx) => (
                <button
                  key={`${m.name}-${idx}`}
                  type="button"
                  onClick={() =>
                    setDrilldown({
                      title: m.name,
                      subtitle: `Merchant / Pos Pengeluaran · ${fullPeriodLabel}`,
                      search: m.name,
                      type: 'expense',
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 py-2.5 px-1.5 text-left transition-colors hover:bg-[var(--surface-subtle)] rounded-xl cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/12 text-[11px] font-bold text-[var(--primary)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--foreground)]">{m.name}</p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        {m.tx_count}x · Rata-rata <MoneyAmount amount={m.avg_amount} />
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-[var(--danger)] tabular-nums">
                      <MoneyAmount amount={m.total} />
                    </p>
                    <p className="text-[10px] text-[var(--muted-foreground)]">{m.share_pct}%</p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-[var(--muted-foreground)]">Belum ada data pengeluaran pada periode ini.</p>
          )}
        </GlassCard>
      </div>

      {/* Top 10 Largest Transactions */}
      <GlassCard className="p-5 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold">Top 10 Pengeluaran Terbesar</h2>
          <p className="text-xs text-[var(--muted-foreground)]">Transaksi individual dengan nominal tertinggi pada {fullPeriodLabel}</p>
        </div>

        {deepDive && deepDive.top_transactions.length > 0 ? (
          <div className="divide-y divide-[var(--border-subtle)]">
            {deepDive.top_transactions.map((tx, idx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-5 text-center text-xs font-bold text-[var(--muted-foreground)] shrink-0">
                    #{idx + 1}
                  </span>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: tx.category_color }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--foreground)]">{tx.title}</p>
                    <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                      {formatShortDate(tx.date, locale)} · {tx.wallet_name} · {tx.category_name}
                      {tx.merchant ? ` · ${tx.merchant}` : ''}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[var(--danger)] tabular-nums shrink-0">
                  -<MoneyAmount amount={tx.amount} />
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-xs text-[var(--muted-foreground)]">Belum ada transaksi pengeluaran pada periode ini.</p>
        )}
      </GlassCard>

      {/* Drill-Down Transactions Sheet */}
      <GlassSheet
        open={Boolean(drilldown)}
        onOpenChange={(open) => {
          if (!open) setDrilldown(null)
        }}
        title={drilldown?.title || 'Detail Transaksi'}
        description={drilldown?.subtitle || ''}
      >
        {drilldownLoading ? (
          <div className="flex items-center justify-center py-10 text-xs text-[var(--muted-foreground)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Memuat transaksi...
          </div>
        ) : (drilldownRes?.data || []).length === 0 ? (
          <p className="py-10 text-center text-xs text-[var(--muted-foreground)]">
            Tidak ada transaksi ditemukan pada filter ini.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {(drilldownRes?.data || []).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--foreground)]">{tx.title}</p>
                  <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                    {formatShortDate(tx.transaction_date, locale)} · {tx.wallet_name}
                    {tx.merchant ? ` · ${tx.merchant}` : ''}
                  </p>
                </div>
                <span
                  className={cn(
                    'text-xs font-bold tabular-nums shrink-0',
                    tx.type === 'income' ? 'text-[var(--success)]' : 'text-[var(--danger)]',
                  )}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  <MoneyAmount amount={tx.amount} />
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassSheet>
    </div>
  )
}
