import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { budgetsApi, categoriesApi } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import type { Budget } from '@/types/api'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { GlassSheet } from '@/components/shared/glass-sheet'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { cn } from '@/lib/utils'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function BudgetsPage() {
  const queryClient = useQueryClient()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Budget | null>(null)
  const [deleting, setDeleting] = useState<Budget | null>(null)

  const [categoryId, setCategoryId] = useState('')
  const [name, setName] = useState('')
  const [amountLimit, setAmountLimit] = useState('')
  const [threshold, setThreshold] = useState('80')

  const { data: res, isLoading } = useQuery({
    queryKey: ['budgets', year, month],
    queryFn: () => budgetsApi.list({ period_year: year, period_month: month, period_type: 'monthly' }),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'expense'],
    queryFn: () => categoriesApi.list({ type: 'expense' }),
  })

  const openCreate = () => {
    setEditing(null)
    setCategoryId('')
    setName('')
    setAmountLimit('')
    setThreshold('80')
    setDrawerOpen(true)
  }

  const openEdit = (b: Budget) => {
    setEditing(b)
    setCategoryId(b.category_id || '')
    setName(b.name || '')
    setAmountLimit(String(b.amount_limit))
    setThreshold(String(b.alert_threshold_pct))
    setDrawerOpen(true)
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editing) {
        return budgetsApi.update(editing.id, {
          name: name.trim() || null,
          amount_limit: Number(amountLimit),
          alert_threshold_pct: Number(threshold) || 80,
        })
      }
      return budgetsApi.create({
        category_id: categoryId || null,
        name: name.trim() || null,
        period_type: 'monthly',
        period_year: year,
        period_month: month,
        amount_limit: Number(amountLimit),
        alert_threshold_pct: Number(threshold) || 80,
      })
    },
    onSuccess: () => {
      toast.success(editing ? 'Anggaran diperbarui.' : 'Anggaran baru dibuat.')
      queryClient.invalidateQueries({ queryKey: ['budgets'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setDrawerOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const copyMutation = useMutation({
    mutationFn: () => budgetsApi.copyPrevious({ target_year: year, target_month: month }),
    onSuccess: (data) => {
      toast.success(data.copied > 0 ? `${data.copied} anggaran disalin dari bulan sebelumnya.` : 'Tidak ada anggaran baru untuk disalin.')
      queryClient.invalidateQueries({ queryKey: ['budgets'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => budgetsApi.remove(id),
    onSuccess: () => {
      toast.success('Anggaran dihapus.')
      queryClient.invalidateQueries({ queryKey: ['budgets'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setDeleting(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const items = res?.data || []
  const summary = (res?.meta?.summary || {}) as {
    total_limit?: number
    total_spent?: number
    total_remaining?: number
    overall_pct?: number
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Anggaran (Budgets)"
        description="Tetapkan batas pengeluaran bulanan per kategori agar arus kas keluarga tetap sehat."
        actions={
          <>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="glass-input h-9 rounded-xl px-3 text-xs text-[var(--foreground)]"
            >
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <GlassInput
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-9 w-24 text-xs"
            />
            <GlassButton variant="glass" size="sm" onClick={() => copyMutation.mutate()} disabled={copyMutation.isPending}>
              <Copy className="h-3.5 w-3.5" />
              Salin Bulan Lalu
            </GlassButton>
            <GlassButton variant="primary" size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Tambah Budget
            </GlassButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <GlassCard className="p-4">
          <p className="text-xs text-[var(--muted-foreground)]">Total Limit Anggaran</p>
          <p className="mt-1 font-display text-xl font-bold">
            <MoneyAmount amount={summary.total_limit || 0} />
          </p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs text-[var(--muted-foreground)]">Sudah Terpakai ({summary.overall_pct || 0}%)</p>
          <p className="mt-1 font-display text-xl font-bold text-[var(--danger)]">
            <MoneyAmount amount={summary.total_spent || 0} />
          </p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs text-[var(--muted-foreground)]">Sisa Anggaran</p>
          <p className="mt-1 font-display text-xl font-bold text-[var(--success)]">
            <MoneyAmount amount={summary.total_remaining || 0} />
          </p>
        </GlassCard>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <GlassSkeleton key={i} className="h-36 rounded-[22px]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <GlassCard className="p-8">
          <GlassEmptyState
            title={`Belum ada budget untuk ${MONTHS[month - 1]} ${year}`}
            description="Buat anggaran baru atau salin dari bulan sebelumnya."
            action={
              <GlassButton variant="primary" size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Buat Budget Pertama
              </GlassButton>
            }
          />
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((b) => (
            <GlassCard key={b.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold">{b.category_name || b.name || 'Budget Umum'}</h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Peringatan di {b.alert_threshold_pct}%
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <GlassBadge
                    variant={b.status === 'exceeded' ? 'danger' : b.status === 'warning' ? 'warning' : 'success'}
                  >
                    {b.status === 'exceeded' ? 'Melebihi' : b.status === 'warning' ? 'Hampir Habis' : 'Aman'}
                  </GlassBadge>
                  <GlassButton variant="ghost" size="icon-sm" onClick={() => openEdit(b)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </GlassButton>
                  <GlassButton variant="ghost" size="icon-sm" onClick={() => setDeleting(b)}>
                    <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                  </GlassButton>
                </div>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-500',
                    b.status === 'exceeded'
                      ? 'bg-[var(--danger)]'
                      : b.status === 'warning'
                        ? 'bg-[var(--warning)]'
                        : 'bg-[var(--success)]',
                  )}
                  style={{ width: `${Math.min(100, b.usage_pct)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span>
                  Terpakai <strong className="text-[var(--foreground)]"><MoneyAmount amount={b.spent_amount} /></strong> ({b.usage_pct}%)
                </span>
                <span className="text-[var(--muted-foreground)]">
                  Limit <MoneyAmount amount={b.amount_limit} />
                </span>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassSheet
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={editing ? 'Ubah Budget' : 'Tambah Budget Bulanan'}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton variant="glass" onClick={() => setDrawerOpen(false)}>Batal</GlassButton>
            <GlassButton
              variant="primary"
              disabled={!amountLimit || Number(amountLimit) <= 0 || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              Simpan
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-4">
          {!editing && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Kategori Pengeluaran</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="glass-input h-10 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
              >
                <option value="">Total Semua Pengeluaran</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Label Budget (Opsional)</label>
            <GlassInput placeholder="cth. Budget Makan Bulanan" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Batas Maksimal (IDR) *</label>
            <GlassInput type="number" min="1" value={amountLimit} onChange={(e) => setAmountLimit(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Threshold Peringatan (%)</label>
            <GlassInput type="number" min="10" max="100" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
          </div>
        </div>
      </GlassSheet>

      <GlassConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Anggaran?"
        description="Anggaran untuk periode ini akan dihapus."
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={() => { if (deleting) deleteMutation.mutate(deleting.id) }}
      />
    </div>
  )
}
