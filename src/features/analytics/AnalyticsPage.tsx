import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { analyticsApi } from '@/services/api'
import { useUIStore } from '@/stores/ui.store'
import { formatCurrency, formatMonthLabel } from '@/lib/format'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { GlassCard } from '@/components/glass/glass-surfaces'
import { GlassChart } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

export function AnalyticsPage() {
  const now = new Date()
  const locale = useUIStore((s) => s.locale)
  const privacyMode = useUIStore((s) => s.privacyMode)

  const [monthsRange, setMonthsRange] = useState(6)
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [breakdownType, setBreakdownType] = useState<'expense' | 'income'>('expense')

  const { data: trend = [] } = useQuery({
    queryKey: ['analytics', 'trend', monthsRange],
    queryFn: () => analyticsApi.cashflowTrend(monthsRange),
  })

  const { data: breakdown } = useQuery({
    queryKey: ['analytics', 'breakdown', year, month, breakdownType],
    queryFn: () => analyticsApi.categoryBreakdown({ year, month, type: breakdownType }),
  })

  const chartData = trend.map((item) => ({
    ...item,
    label: formatMonthLabel(item.month, locale),
  }))

  const totalIncome = trend.reduce((acc, i) => acc + i.income, 0)
  const totalExpense = trend.reduce((acc, i) => acc + i.expense, 0)
  const totalNet = totalIncome - totalExpense

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analitik & Laporan"
        description="Analisis tren pemasukan, pengeluaran, dan distribusi kategori untuk keputusan finansial lebih cerdas."
        actions={
          <div className="flex items-center gap-2">
            {[6, 12].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMonthsRange(m)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  monthsRange === m
                    ? 'bg-[var(--primary)] text-white shadow-sm'
                    : 'glass-input text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                )}
              >
                {m} Bulan
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <GlassCard className="p-5">
          <p className="text-xs text-[var(--muted-foreground)]">Total Pemasukan ({monthsRange} Bulan)</p>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--success)]">
            <MoneyAmount amount={totalIncome} />
          </p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs text-[var(--muted-foreground)]">Total Pengeluaran ({monthsRange} Bulan)</p>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--danger)]">
            <MoneyAmount amount={totalExpense} />
          </p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs text-[var(--muted-foreground)]">Akumulasi Surplus / Defisit</p>
          <p className="mt-1 font-display text-2xl font-bold">
            <MoneyAmount amount={totalNet} signed colored />
          </p>
        </GlassCard>
      </div>

      <GlassChart
        title={`Perbandingan Arus Kas (${monthsRange} Bulan Terakhir)`}
        description="Pemasukan vs Pengeluaran per bulan"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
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
              <Legend />
              <Bar dataKey="income" name="Pemasukan" fill="#10b981" radius={[8, 8, 0, 0]} />
              <Bar dataKey="expense" name="Pengeluaran" fill="#f43f5e" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassChart>

      <GlassCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Breakdown per Kategori</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              {MONTHS[month - 1]} {year}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={breakdownType}
              onChange={(e) => setBreakdownType(e.target.value as 'expense' | 'income')}
              className="glass-input h-9 rounded-xl px-3 text-xs text-[var(--foreground)]"
            >
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="glass-input h-9 rounded-xl px-3 text-xs text-[var(--foreground)]"
            >
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="glass-input h-9 rounded-xl px-3 text-xs text-[var(--foreground)]"
            >
              {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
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

            <div className="space-y-3">
              {breakdown.items.map((item, idx) => (
                <div key={item.category_id || idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.category_color }} />
                      {item.category_name}
                      <span className="text-[var(--muted-foreground)]">({item.tx_count}x)</span>
                    </span>
                    <span className="font-semibold tabular-nums">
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
            Belum ada data {breakdownType === 'expense' ? 'pengeluaran' : 'pemasukan'} pada periode ini.
          </p>
        )}
      </GlassCard>
    </div>
  )
}
