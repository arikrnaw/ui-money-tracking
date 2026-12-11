import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Calendar, ChevronLeft, ChevronRight, FileSpreadsheet, FileText } from 'lucide-react'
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
import { analyticsApi } from '@/services/api'
import { useUIStore } from '@/stores/ui.store'
import { formatCurrency, formatMonthLabel } from '@/lib/format'
import { getErrorMessage } from '@/lib/axios'
import { exportReportToExcel, exportReportToPdf } from '@/lib/report-export'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { GlassButton, GlassCard } from '@/components/glass/glass-surfaces'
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

type PeriodMode = 'month' | 'year' | 'rolling6' | 'rolling12'

export function AnalyticsPage() {
  const now = new Date()
  const locale = useUIStore((s) => s.locale)
  const privacyMode = useUIStore((s) => s.privacyMode)

  const [periodMode, setPeriodMode] = useState<PeriodMode>('month')
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [breakdownType, setBreakdownType] = useState<'expense' | 'income'>('expense')
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)

  const { data: availableYears } = useQuery({
    queryKey: ['analytics', 'available-years'],
    queryFn: () => analyticsApi.availableYears(),
  })

  const yearOptions = availableYears?.length
    ? availableYears
    : [now.getFullYear() + 1, now.getFullYear(), now.getFullYear() - 1]

  const apiPeriod: 'month' | 'year' | 'rolling' =
    periodMode === 'month' ? 'month' : periodMode === 'year' ? 'year' : 'rolling'
  const rollingMonths = periodMode === 'rolling12' ? 12 : 6

  const { data: trend = [] } = useQuery({
    queryKey: ['analytics', 'trend', periodMode, year, month],
    queryFn: () =>
      analyticsApi.cashflowTrend({
        period: apiPeriod,
        year,
        month,
        months: rollingMonths,
      }),
  })

  const { data: breakdown } = useQuery({
    queryKey: ['analytics', 'breakdown', periodMode, year, month, breakdownType],
    queryFn: () =>
      analyticsApi.categoryBreakdown({
        period: apiPeriod,
        year,
        month,
        months: rollingMonths,
        type: breakdownType,
      }),
  })

  const periodLabel =
    periodMode === 'month'
      ? `${MONTHS[month - 1]} ${year}`
      : periodMode === 'year'
        ? `Tahun ${year}`
        : `${rollingMonths} Bulan Terakhir`

  const chartData = trend.map((item) => ({
    ...item,
    label: periodMode === 'month' ? item.label || item.month.slice(-2) : formatMonthLabel(item.month, locale),
  }))

  const totalIncome = trend.reduce((acc, i) => acc + i.income, 0)
  const totalExpense = trend.reduce((acc, i) => acc + i.expense, 0)
  const totalNet = totalIncome - totalExpense
  const savingsRate = totalIncome > 0 ? Number(((totalNet / totalIncome) * 100).toFixed(1)) : 0

  const stepPeriod = (delta: -1 | 1) => {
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
      const report = await analyticsApi.reportData({
        period: apiPeriod,
        year,
        month,
        months: rollingMonths,
      })
      if (format === 'excel') {
        exportReportToExcel(report, chartData, periodLabel)
        toast.success(`Laporan Excel (${periodLabel}) berhasil diunduh!`)
      } else {
        exportReportToPdf(report, chartData, periodLabel)
        toast.success(`Preview cetak / simpan PDF (${periodLabel}) siap!`)
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengekspor laporan.'))
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analitik & Laporan"
        description="Analisis pemasukan, pengeluaran, dan distribusi kategori per bulan, per tahun, atau rentang berjalan."
        actions={
          <>
            <GlassButton
              variant="glass"
              size="sm"
              disabled={exporting !== null}
              onClick={() => handleExport('excel')}
            >
              <FileSpreadsheet className="h-4 w-4 text-[var(--success)]" />
              {exporting === 'excel' ? 'Menyiapkan...' : 'Export Excel'}
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              disabled={exporting !== null}
              onClick={() => handleExport('pdf')}
            >
              <FileText className="h-4 w-4" />
              {exporting === 'pdf' ? 'Menyiapkan...' : 'Export PDF'}
            </GlassButton>
          </>
        }
      />

      {/* Unified Period Selector Bar */}
      <GlassCard padding="sm" className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'month', label: 'Per Bulan' },
              { id: 'year', label: 'Per Tahun' },
              { id: 'rolling6', label: '6 Bulan' },
              { id: 'rolling12', label: '12 Bulan' },
            ] as Array<{ id: PeriodMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriodMode(tab.id)}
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

        {(periodMode === 'month' || periodMode === 'year') && (
          <div className="flex flex-wrap items-center gap-2">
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
                onChange={(e) => setMonth(Number(e.target.value))}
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
              onChange={(e) => setYear(Number(e.target.value))}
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
          </div>
        )}

        {(periodMode === 'rolling6' || periodMode === 'rolling12') && (
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
            <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span>Menampilkan {periodLabel}</span>
          </div>
        )}
      </GlassCard>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <GlassCard className="p-5">
          <p className="text-xs text-[var(--muted-foreground)]">Total Pemasukan ({periodLabel})</p>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--success)]">
            <MoneyAmount amount={totalIncome} />
          </p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs text-[var(--muted-foreground)]">Total Pengeluaran ({periodLabel})</p>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--danger)]">
            <MoneyAmount amount={totalExpense} />
          </p>
        </GlassCard>
        <GlassCard className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[var(--muted-foreground)]">Surplus / Defisit ({periodLabel})</p>
            {totalIncome > 0 && (
              <GlassBadge variant={savingsRate >= 0 ? 'success' : 'danger'} showIcon={false}>
                {savingsRate >= 0 ? '+' : ''}
                {savingsRate}%
              </GlassBadge>
            )}
          </div>
          <p className="mt-1 font-display text-2xl font-bold">
            <MoneyAmount amount={totalNet} signed colored />
          </p>
        </GlassCard>
      </div>

      {/* Cashflow Bar Chart */}
      <GlassChart
        title={
          periodMode === 'month'
            ? `Arus Kas Harian — ${periodLabel}`
            : periodMode === 'year'
              ? `Arus Kas Bulanan — ${periodLabel}`
              : `Perbandingan Arus Kas (${periodLabel})`
        }
        description={
          periodMode === 'month'
            ? 'Pemasukan vs Pengeluaran per tanggal di bulan terpilih'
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

      {/* Category Breakdown (Synchronized with Selected Period) */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Breakdown per Kategori</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              {periodLabel} · Total <MoneyAmount amount={breakdown?.total || 0} />
            </p>
          </div>
          <div className="flex items-center gap-2">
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
        </div>

        {breakdown && breakdown.items.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-center">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown.items}
                    dataKey="total"
                    nameKey="category_name"
                    innerRadius={58}
                    outerRadius={96}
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

            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {breakdown.items.map((item, idx) => (
                <div key={item.category_id || idx} className="space-y-1">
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
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="py-10 text-center text-xs text-[var(--muted-foreground)]">
            Belum ada data {breakdownType === 'expense' ? 'pengeluaran' : 'pemasukan'} pada periode {periodLabel}.
          </p>
        )}
      </GlassCard>
    </div>
  )
}
