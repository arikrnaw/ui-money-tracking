import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react'
import { toast } from 'sonner'
import { categoriesApi, tagsApi, transactionsApi, walletsApi } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { toInputDate } from '@/lib/format'
import type { Transaction, TransactionType } from '@/types/api'
import { GlassSheet } from '@/components/shared/glass-sheet'
import { GlassButton, GlassInput, GlassTextarea } from '@/components/glass/glass-surfaces'
import { cn } from '@/lib/utils'

interface QuickTransactionDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTx?: Transaction | null
}

export function QuickTransactionDrawer({ open, onOpenChange, initialTx }: QuickTransactionDrawerProps) {
  const queryClient = useQueryClient()
  const [type, setType] = useState<TransactionType>('expense')
  const [walletId, setWalletId] = useState('')
  const [targetWalletId, setTargetWalletId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [adminFee, setAdminFee] = useState('0')
  const [title, setTitle] = useState('')
  const [merchant, setMerchant] = useState('')
  const [txDate, setTxDate] = useState(toInputDate())
  const [notes, setNotes] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  const { data: walletsRes } = useQuery({
    queryKey: ['wallets', 'active'],
    queryFn: () => walletsApi.list({ include_archived: false }),
    enabled: open,
  })
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
    enabled: open,
  })
  const { data: tags = [] } = useQuery({
    queryKey: ['tags'],
    queryFn: () => tagsApi.list(),
    enabled: open,
  })

  const wallets = walletsRes?.data || []
  const filteredCategories = categories.filter((c) => c.type === type)

  useEffect(() => {
    if (!open) return
    if (initialTx) {
      setType(initialTx.type)
      setWalletId(initialTx.wallet_id)
      setTargetWalletId(initialTx.target_wallet_id || '')
      setCategoryId(initialTx.category_id || '')
      setAmount(String(initialTx.amount))
      setAdminFee(String(initialTx.admin_fee || 0))
      setTitle(initialTx.title)
      setMerchant(initialTx.merchant || '')
      setTxDate(toInputDate(initialTx.transaction_date))
      setNotes(initialTx.notes || '')
      setSelectedTags((initialTx.tags || []).map((t) => t.id))
    } else {
      setType('expense')
      setAmount('')
      setAdminFee('0')
      setTitle('')
      setMerchant('')
      setTxDate(toInputDate())
      setNotes('')
      setSelectedTags([])
      setCategoryId('')
      if (wallets.length && !walletId) setWalletId(wallets[0].id)
      if (wallets.length > 1 && !targetWalletId) setTargetWalletId(wallets[1].id)
    }
  }, [open, initialTx, wallets.length])

  useEffect(() => {
    if (!walletId && wallets.length) setWalletId(wallets[0].id)
    if (!targetWalletId && wallets.length > 1) setTargetWalletId(wallets[1].id)
  }, [wallets, walletId, targetWalletId])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const isToday = txDate === toInputDate()
      const txTimestamp = isToday
        ? new Date().toISOString()
        : new Date(`${txDate}T12:00:00+07:00`).toISOString()
      const payload: Record<string, unknown> = {
        wallet_id: walletId,
        type,
        amount: Number(amount),
        title: title.trim() || (type === 'transfer' ? 'Transfer Antar Dompet' : 'Transaksi'),
        transaction_date: txTimestamp,
        merchant: merchant.trim() || null,
        notes: notes.trim() || null,
        tag_ids: selectedTags,
      }
      if (type === 'transfer') {
        payload.target_wallet_id = targetWalletId
        payload.admin_fee = Number(adminFee) || 0
      } else {
        payload.category_id = categoryId || null
      }

      if (initialTx) return transactionsApi.update(initialTx.id, payload)
      return transactionsApi.create(payload)
    },
    onSuccess: () => {
      toast.success(initialTx ? 'Transaksi diperbarui.' : 'Transaksi berhasil dicatat!')
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      queryClient.invalidateQueries({ queryKey: ['budgets'] })
      onOpenChange(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const toggleTag = (id: string) => {
    setSelectedTags((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  return (
    <GlassSheet
      open={open}
      onOpenChange={onOpenChange}
      title={initialTx ? 'Ubah Transaksi' : 'Catat Transaksi'}
      description="Saldo dompet otomatis ter-update secara atomik."
      footer={
        <div className="flex w-full justify-end gap-2 sm:w-auto">
          <GlassButton variant="glass" onClick={() => onOpenChange(false)} className="flex-1 sm:flex-initial">
            Batal
          </GlassButton>
          <GlassButton
            variant="primary"
            disabled={saveMutation.isPending || !walletId || !amount || Number(amount) <= 0}
            onClick={() => saveMutation.mutate()}
            className="flex-1 sm:flex-initial"
          >
            {saveMutation.isPending ? 'Menyimpan...' : initialTx ? 'Simpan Perubahan' : 'Catat Transaksi'}
          </GlassButton>
        </div>
      }
    >
      <div className="space-y-3 sm:space-y-4">
        {/* Type Switcher */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1">
          {[
            { value: 'expense' as const, label: 'Pengeluaran', icon: ArrowUpRight, color: 'text-[var(--danger)]' },
            { value: 'income' as const, label: 'Pemasukan', icon: ArrowDownLeft, color: 'text-[var(--success)]' },
            { value: 'transfer' as const, label: 'Transfer', icon: ArrowLeftRight, color: 'text-[var(--primary)]' },
          ].map((opt) => {
            const Icon = opt.icon
            const active = type === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setType(opt.value)
                  setCategoryId('')
                }}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all cursor-pointer',
                  active ? 'glass-surface text-[var(--foreground)] shadow-sm' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                )}
              >
                <Icon className={cn('h-3.5 w-3.5', active && opt.color)} />
                {opt.label}
              </button>
            )
          })}
        </div>

        {/* Amount */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Nominal (IDR) *</label>
          <GlassInput
            type="number"
            min="1"
            step="1000"
            placeholder="cth. 150000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="text-lg font-semibold tabular-nums"
          />
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Judul / Deskripsi *</label>
          <GlassInput
            placeholder={type === 'income' ? 'cth. Gaji Bulanan' : type === 'transfer' ? 'cth. Topup GoPay' : 'cth. Makan Siang Keluarga'}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {/* Wallets */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">
              {type === 'transfer' ? 'Dari Dompet *' : 'Dompet / Rekening *'}
            </label>
            <select
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="glass-input h-9.5 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
            >
              <option value="">Pilih dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.currency})
                </option>
              ))}
            </select>
          </div>

          {type === 'transfer' ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Ke Dompet *</label>
              <select
                value={targetWalletId}
                onChange={(e) => setTargetWalletId(e.target.value)}
                className="glass-input h-9.5 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
              >
                <option value="">Pilih tujuan</option>
                {wallets
                  .filter((w) => w.id !== walletId)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.currency})
                    </option>
                  ))}
              </select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="glass-input h-9.5 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
              >
                <option value="">Tanpa kategori</option>
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Date + Admin Fee / Merchant */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Tanggal</label>
            <GlassInput type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)} />
          </div>
          {type === 'transfer' ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Biaya Admin (Opsional)</label>
              <GlassInput
                type="number"
                min="0"
                value={adminFee}
                onChange={(e) => setAdminFee(e.target.value)}
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Merchant / Sumber</label>
              <GlassInput
                placeholder="cth. Superindo, Tokopedia"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Label / Tag</label>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => {
                const active = selectedTags.includes(tag.id)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer',
                      active
                        ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
                    )}
                  >
                    #{tag.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Catatan</label>
          <GlassTextarea
            rows={2}
            placeholder="Catatan tambahan..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[64px]"
          />
        </div>
      </div>
    </GlassSheet>
  )
}
