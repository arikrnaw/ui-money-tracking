import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, Pause, Pencil, Play, Plus, Trash2, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { categoriesApi, recurringApi, walletsApi } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { formatShortDate, toInputDate } from '@/lib/format'
import { useUIStore } from '@/stores/ui.store'
import type { RecurringRule, TransactionType } from '@/types/api'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { GlassSheet } from '@/components/shared/glass-sheet'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'

export function RecurringPage() {
  const queryClient = useQueryClient()
  const locale = useUIStore((s) => s.locale)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringRule | null>(null)
  const [deleting, setDeleting] = useState<RecurringRule | null>(null)

  const [type, setType] = useState<TransactionType>('expense')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [walletId, setWalletId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly')
  const [scheduleDate, setScheduleDate] = useState(toInputDate())
  const [autoPost, setAutoPost] = useState(true)

  const { data: res, isLoading } = useQuery({
    queryKey: ['recurring'],
    queryFn: () => recurringApi.list(),
  })
  const { data: walletsRes } = useQuery({
    queryKey: ['wallets', 'active'],
    queryFn: () => walletsApi.list({ include_archived: false }),
  })
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
  })

  const openCreate = () => {
    setEditing(null)
    setType('expense')
    setTitle('')
    setAmount('')
    setWalletId(wallets[0]?.id || '')
    setCategoryId('')
    setFrequency('monthly')
    setScheduleDate(toInputDate())
    setAutoPost(true)
    setSheetOpen(true)
  }

  const openEdit = (rule: RecurringRule) => {
    setEditing(rule)
    setType(rule.type)
    setTitle(rule.title)
    setAmount(String(rule.amount))
    setWalletId(rule.wallet_id)
    setCategoryId(rule.category_id || '')
    setFrequency(rule.frequency)
    setScheduleDate(toInputDate(rule.next_run_date))
    setAutoPost(Boolean(rule.auto_post))
    setSheetOpen(true)
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editing) {
        return recurringApi.update(editing.id, {
          type,
          title: title.trim(),
          amount: Number(amount),
          wallet_id: walletId,
          category_id: categoryId || null,
          frequency,
          next_run_date: scheduleDate,
          auto_post: autoPost,
        })
      }
      return recurringApi.create({
        type,
        title: title.trim(),
        amount: Number(amount),
        wallet_id: walletId,
        category_id: categoryId || null,
        frequency,
        start_date: scheduleDate,
        auto_post: autoPost,
      })
    },
    onSuccess: () => {
      toast.success(editing ? 'Jadwal rutin berhasil diperbarui.' : 'Jadwal rutin berhasil dibuat.')
      queryClient.invalidateQueries({ queryKey: ['recurring'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setSheetOpen(false)
      setEditing(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const executeMutation = useMutation({
    mutationFn: (id: string) => recurringApi.execute(id),
    onSuccess: () => {
      toast.success('Transaksi rutin berhasil dicatat & jadwal berikutnya diperbarui!')
      queryClient.invalidateQueries({ queryKey: ['recurring'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) => recurringApi.update(id, { is_active }),
    onSuccess: () => {
      toast.success('Status jadwal diperbarui.')
      queryClient.invalidateQueries({ queryKey: ['recurring'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => recurringApi.remove(id),
    onSuccess: () => {
      toast.success('Jadwal rutin dihapus.')
      queryClient.invalidateQueries({ queryKey: ['recurring'] })
      setDeleting(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const rules = res?.data || []
  const wallets = walletsRes?.data || []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tagihan & Transaksi Rutin"
        description="Kelola jadwal gajian, listrik, internet, cicilan, dan langganan bulanan agar otomatis tercatat tepat waktu (WIB)."
        actions={
          <GlassButton variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Jadwal
          </GlassButton>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <GlassSkeleton key={i} className="h-24 rounded-[22px]" />)}
        </div>
      ) : rules.length === 0 ? (
        <GlassCard className="p-8">
          <GlassEmptyState
            title="Belum ada jadwal transaksi rutin"
            description="Tambahkan tagihan bulanan atau jadwal gajian Anda."
          />
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {rules.map((r) => (
            <GlassCard key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)]">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-display text-sm font-semibold">{r.title}</h3>
                    <GlassBadge variant={r.is_active ? 'success' : 'default'}>
                      {r.is_active ? r.frequency : 'Dijeda'}
                    </GlassBadge>
                    {r.auto_post && <GlassBadge variant="info">Auto-Post</GlassBadge>}
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Berikutnya: <strong>{formatShortDate(r.next_run_date, locale)}</strong> · {r.wallet_name}
                    {r.category_name ? ` · ${r.category_name}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <MoneyAmount
                  amount={r.type === 'expense' ? -r.amount : r.amount}
                  signed
                  colored
                  className="mr-2 font-display text-base font-bold"
                />
                <GlassButton
                  variant="primary"
                  size="sm"
                  disabled={executeMutation.isPending}
                  onClick={() => executeMutation.mutate(r.id)}
                >
                  <Zap className="h-3.5 w-3.5" />
                  Catat Sekarang
                </GlassButton>
                <GlassButton
                  variant="glass"
                  size="icon-sm"
                  onClick={() => openEdit(r)}
                  title="Edit Jadwal"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </GlassButton>
                <GlassButton
                  variant="glass"
                  size="icon-sm"
                  onClick={() => toggleMutation.mutate({ id: r.id, is_active: !r.is_active })}
                  title={r.is_active ? 'Jeda' : 'Aktifkan'}
                >
                  {r.is_active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </GlassButton>
                <GlassButton variant="ghost" size="icon-sm" onClick={() => setDeleting(r)} title="Hapus">
                  <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                </GlassButton>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassSheet
        open={sheetOpen}
        onOpenChange={(open) => {
          setSheetOpen(open)
          if (!open) setEditing(null)
        }}
        title={editing ? 'Edit Jadwal Rutin' : 'Tambah Jadwal Rutin'}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton variant="glass" onClick={() => setSheetOpen(false)}>Batal</GlassButton>
            <GlassButton
              variant="primary"
              disabled={!title.trim() || !amount || !walletId || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {editing ? 'Simpan Perubahan' : 'Simpan'}
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Tipe</label>
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value as TransactionType)
                  setCategoryId('')
                }}
                className="glass-input h-9.5 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
              >
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Frekuensi</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as typeof frequency)}
                className="glass-input h-9.5 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
              >
                <option value="daily">Harian</option>
                <option value="weekly">Mingguan</option>
                <option value="monthly">Bulanan</option>
                <option value="yearly">Tahunan</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Nama Tagihan / Jadwal *</label>
            <GlassInput placeholder="cth. Internet Biznet, Gaji Bulanan" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Nominal (IDR) *</label>
              <GlassInput type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">
                {editing ? 'Jadwal Berikutnya *' : 'Tanggal Mulai *'}
              </label>
              <GlassInput type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Dompet *</label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="glass-input h-9.5 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
              >
                <option value="">Pilih dompet</option>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="glass-input h-9.5 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
              >
                <option value="">Opsional</option>
                {categories.filter((c) => c.type === type).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={autoPost} onChange={(e) => setAutoPost(e.target.checked)} />
            Catat otomatis saat jatuh tempo WIB (Auto-Post)
          </label>
        </div>
      </GlassSheet>

      <GlassConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Jadwal Rutin?"
        description={`Jadwal "${deleting?.title}" akan dihapus.`}
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={() => { if (deleting) deleteMutation.mutate(deleting.id) }}
      />
    </div>
  )
}
