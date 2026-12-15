import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Calendar, Download, Pencil, Plus, ReceiptText, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { categoriesApi, transactionsApi, walletsApi } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { formatShortDate } from '@/lib/format'
import { useUIStore } from '@/stores/ui.store'
import type { Transaction } from '@/types/api'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassEmptyState, GlassSearch, GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { ReceiptViewerDialog } from '@/components/shared/receipt-viewer-dialog'
import { QuickTransactionDrawer } from './QuickTransactionDrawer'
import { cn } from '@/lib/utils'

export function TransactionsPage() {
  const queryClient = useQueryClient()
  const locale = useUIStore((s) => s.locale)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [walletFilter, setWalletFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingTx, setEditingTx] = useState<Transaction | null>(null)
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null)
  const [viewingReceiptTxId, setViewingReceiptTxId] = useState<string | null>(null)

  const filters = {
    page,
    limit: 20,
    search: search.trim() || undefined,
    type: typeFilter || undefined,
    wallet_id: walletFilter || undefined,
    category_id: categoryFilter || undefined,
    date_from: dateFrom ? new Date(`${dateFrom}T00:00:00Z`).toISOString() : undefined,
    date_to: dateTo ? new Date(`${dateTo}T23:59:59Z`).toISOString() : undefined,
  }

  const { data: txRes, isLoading } = useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => transactionsApi.list(filters),
  })

  const { data: walletsRes } = useQuery({
    queryKey: ['wallets', 'all'],
    queryFn: () => walletsApi.list({ include_archived: true }),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => transactionsApi.remove(id),
    onSuccess: () => {
      toast.success('Transaksi dihapus dan saldo dompet telah dikembalikan.')
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      queryClient.invalidateQueries({ queryKey: ['budgets'] })
      setDeletingTx(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const handleExport = async () => {
    try {
      const blob = await transactionsApi.exportCsv(filters)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `money-tracking-transactions-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Ekspor CSV berhasil diunduh.')
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const items = txRes?.data || []
  const meta = txRes?.meta
  const summary = (meta?.summary || {}) as {
    total_income?: number
    total_expense?: number
    net_cashflow?: number
  }
  const hasActiveFilters = Boolean(
    search.trim() || typeFilter || walletFilter || categoryFilter || dateFrom || dateTo,
  )

  const resetFilters = () => {
    setSearch('')
    setTypeFilter('')
    setWalletFilter('')
    setCategoryFilter('')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transaksi"
        description="Catat pemasukan, pengeluaran, dan transfer antar dompet dengan pembaruan saldo otomatis."
        actions={
          <>
            <GlassButton variant="glass" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export CSV
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingTx(null)
                setDrawerOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Catat Transaksi
            </GlassButton>
          </>
        }
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <GlassCard className="px-4 py-3.5">
          <p className="text-xs text-[var(--muted-foreground)]">Total Pemasukan (Filter)</p>
          <p className="mt-1 font-display text-lg font-bold text-[var(--success)]">
            <MoneyAmount amount={summary.total_income || 0} />
          </p>
        </GlassCard>
        <GlassCard className="px-4 py-3.5">
          <p className="text-xs text-[var(--muted-foreground)]">Total Pengeluaran (Filter)</p>
          <p className="mt-1 font-display text-lg font-bold text-[var(--danger)]">
            <MoneyAmount amount={summary.total_expense || 0} />
          </p>
        </GlassCard>
        <GlassCard className="px-4 py-3.5">
          <p className="text-xs text-[var(--muted-foreground)]">Arus Kas Bersih</p>
          <p className="mt-1 font-display text-lg font-bold">
            <MoneyAmount amount={summary.net_cashflow || 0} signed colored />
          </p>
        </GlassCard>
      </div>

      {/* Filters */}
      <GlassCard padding="sm" className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <GlassSearch
            placeholder="Cari judul, merchant, catatan..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            onClear={() => {
              setSearch('')
              setPage(1)
            }}
            className="sm:col-span-2 lg:col-span-4"
          />
          <select
            aria-label="Filter tipe transaksi"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value)
              setPage(1)
            }}
            className="glass-input h-9.5 w-full min-w-0 rounded-xl px-3 text-xs text-[var(--foreground)] lg:col-span-2"
          >
            <option value="">Semua Tipe</option>
            <option value="income">Pemasukan</option>
            <option value="expense">Pengeluaran</option>
            <option value="transfer">Transfer</option>
          </select>
          <select
            aria-label="Filter dompet"
            value={walletFilter}
            onChange={(e) => {
              setWalletFilter(e.target.value)
              setPage(1)
            }}
            className="glass-input h-9.5 w-full min-w-0 rounded-xl px-3 text-xs text-[var(--foreground)] lg:col-span-3"
          >
            <option value="">Semua Dompet</option>
            {(walletsRes?.data || []).map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter kategori"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value)
              setPage(1)
            }}
            className="glass-input h-9.5 w-full min-w-0 rounded-xl px-3 text-xs text-[var(--foreground)] lg:col-span-3"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)] shrink-0">
              <Calendar className="h-3.5 w-3.5" />
              Rentang Tanggal
            </span>
            <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center">
              <GlassInput
                type="date"
                aria-label="Dari tanggal"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value)
                  setPage(1)
                }}
                className="w-full sm:w-40 text-xs"
              />
              <span className="hidden text-xs text-[var(--muted-foreground)] sm:inline">—</span>
              <GlassInput
                type="date"
                aria-label="Sampai tanggal"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value)
                  setPage(1)
                }}
                className="w-full sm:w-40 text-xs"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <GlassButton
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="self-start sm:self-auto text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </GlassButton>
          )}
        </div>
      </GlassCard>

      {/* Ledger Table */}
      <GlassCard className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <GlassSkeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-8">
            <GlassEmptyState
              title="Belum ada transaksi"
              description="Mulai catat pemasukan, pengeluaran, atau transfer pertama Anda."
              action={
                <GlassButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditingTx(null)
                    setDrawerOpen(true)
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Catat Transaksi
                </GlassButton>
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-xs text-[var(--muted-foreground)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Transaksi</th>
                    <th className="px-4 py-3 font-medium">Dompet</th>
                    <th className="px-4 py-3 font-medium">Kategori</th>
                    <th className="px-4 py-3 font-medium">Tanggal</th>
                    <th className="px-4 py-3 text-right font-medium">Nominal</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {items.map((tx) => (
                    <tr key={tx.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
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
                              <ArrowLeftRight className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[var(--foreground)]">{tx.title}</p>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                              {tx.merchant && <span>{tx.merchant}</span>}
                              {tx.tags?.map((tg) => (
                                <span key={tg.id} className="rounded-full bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px]">
                                  #{tg.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-medium">{tx.wallet_name}</span>
                        {tx.target_wallet_name && (
                          <span className="text-[var(--muted-foreground)]"> → {tx.target_wallet_name}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {tx.category_name ? (
                          <GlassBadge variant="default">{tx.category_name}</GlassBadge>
                        ) : (
                          <GlassBadge variant="info">{tx.type}</GlassBadge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--muted-foreground)] whitespace-nowrap">
                        {formatShortDate(tx.transaction_date, locale)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                        <MoneyAmount
                          amount={tx.type === 'expense' ? -tx.amount : tx.amount}
                          signed={tx.type !== 'transfer'}
                          colored={tx.type !== 'transfer'}
                        />
                        {tx.admin_fee > 0 && (
                          <div className="text-[10px] font-normal text-[var(--muted-foreground)]">
                            Fee <MoneyAmount amount={tx.admin_fee} />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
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
                          <GlassButton
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => {
                              setEditingTx(tx)
                              setDrawerOpen(true)
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </GlassButton>
                          <GlassButton variant="ghost" size="icon-sm" onClick={() => setDeletingTx(tx)}>
                            <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                          </GlassButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {meta && (meta.total_pages || 1) > 1 && (
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--muted-foreground)]">
                <span>
                  Halaman {meta.page} dari {meta.total_pages} ({meta.total} transaksi)
                </span>
                <div className="flex gap-2">
                  <GlassButton variant="glass" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    Sebelumnya
                  </GlassButton>
                  <GlassButton
                    variant="glass"
                    size="sm"
                    disabled={page >= (meta.total_pages || 1)}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Berikutnya
                  </GlassButton>
                </div>
              </div>
            )}
          </>
        )}
      </GlassCard>

      <QuickTransactionDrawer open={drawerOpen} onOpenChange={setDrawerOpen} initialTx={editingTx} />

      <ReceiptViewerDialog
        transactionId={viewingReceiptTxId}
        onOpenChange={(open) => !open && setViewingReceiptTxId(null)}
      />

      <GlassConfirmDialog
        open={Boolean(deletingTx)}
        onOpenChange={(o) => !o && setDeletingTx(null)}
        title="Hapus Transaksi?"
        description={`Transaksi "${deletingTx?.title}" akan dihapus dan saldo dompet otomatis dikembalikan.`}
        variant="destructive"
        confirmLabel="Hapus Transaksi"
        loading={deleteMutation.isPending}
        onConfirm={() => { if (deletingTx) deleteMutation.mutate(deletingTx.id) }}
      />
    </div>
  )
}
