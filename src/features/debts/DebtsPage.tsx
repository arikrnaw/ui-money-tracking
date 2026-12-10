import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, HandCoins, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { debtsApi, walletsApi } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { formatShortDate } from '@/lib/format'
import { useUIStore } from '@/stores/ui.store'
import type { Debt } from '@/types/api'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { GlassSheet } from '@/components/shared/glass-sheet'
import { GlassButton, GlassCard, GlassInput, GlassTextarea } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'
import { cn } from '@/lib/utils'

export function DebtsPage() {
  const queryClient = useQueryClient()
  const locale = useUIStore((s) => s.locale)

  const [tab, setTab] = useState<'payable' | 'receivable'>('payable')
  const [createOpen, setCreateOpen] = useState(false)
  const [paying, setPaying] = useState<Debt | null>(null)
  const [deleting, setDeleting] = useState<Debt | null>(null)

  const [personName, setPersonName] = useState('')
  const [personContact, setPersonContact] = useState('')
  const [title, setTitle] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')

  const [payAmount, setPayAmount] = useState('')
  const [payWalletId, setPayWalletId] = useState('')
  const [recordTx, setRecordTx] = useState(true)
  const [payNotes, setPayNotes] = useState('')

  const { data: res, isLoading } = useQuery({
    queryKey: ['debts', tab],
    queryFn: () => debtsApi.list({ type: tab }),
  })
  const { data: walletsRes } = useQuery({
    queryKey: ['wallets', 'active'],
    queryFn: () => walletsApi.list({ include_archived: false }),
  })

  const createMutation = useMutation({
    mutationFn: () =>
      debtsApi.create({
        type: tab,
        person_name: personName.trim(),
        person_contact: personContact.trim() || null,
        title: title.trim(),
        total_amount: Number(totalAmount),
        due_date: dueDate || null,
        notes: notes.trim() || null,
      }),
    onSuccess: () => {
      toast.success(tab === 'payable' ? 'Catatan hutang ditambahkan.' : 'Catatan piutang ditambahkan.')
      queryClient.invalidateQueries({ queryKey: ['debts'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setCreateOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const payMutation = useMutation({
    mutationFn: () =>
      debtsApi.pay(paying!.id, {
        amount: Number(payAmount),
        wallet_id: payWalletId || null,
        record_transaction: recordTx && Boolean(payWalletId),
        notes: payNotes.trim() || null,
      }),
    onSuccess: () => {
      toast.success('Pembayaran cicilan/pelunasan tercatat!')
      queryClient.invalidateQueries({ queryKey: ['debts'] })
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setPaying(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => debtsApi.remove(id),
    onSuccess: () => {
      toast.success('Catatan dihapus.')
      queryClient.invalidateQueries({ queryKey: ['debts'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setDeleting(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const items = res?.data || []
  const summary = (res?.meta?.summary || {}) as {
    total_payable_remaining?: number
    total_receivable_remaining?: number
  }
  const wallets = walletsRes?.data || []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hutang & Piutang"
        description="Catat cicilan hutang, talangan, maupun piutang teman/keluarga beserta riwayat pembayarannya."
        actions={
          <GlassButton
            variant="primary"
            size="sm"
            onClick={() => {
              setPersonName('')
              setPersonContact('')
              setTitle('')
              setTotalAmount('')
              setDueDate('')
              setNotes('')
              setCreateOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            {tab === 'payable' ? 'Catat Hutang' : 'Catat Piutang'}
          </GlassButton>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <GlassCard
          onClick={() => setTab('payable')}
          className={cn(
            'p-5 cursor-pointer transition-all',
            tab === 'payable' && 'ring-2 ring-[var(--danger)]/60',
          )}
        >
          <p className="text-xs text-[var(--muted-foreground)]">Total Sisa Hutang (Payable)</p>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--danger)]">
            <MoneyAmount amount={summary.total_payable_remaining || 0} />
          </p>
        </GlassCard>
        <GlassCard
          onClick={() => setTab('receivable')}
          className={cn(
            'p-5 cursor-pointer transition-all',
            tab === 'receivable' && 'ring-2 ring-[var(--success)]/60',
          )}
        >
          <p className="text-xs text-[var(--muted-foreground)]">Total Sisa Piutang (Receivable)</p>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--success)]">
            <MoneyAmount amount={summary.total_receivable_remaining || 0} />
          </p>
        </GlassCard>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <GlassSkeleton key={i} className="h-32 rounded-[22px]" />)}
        </div>
      ) : items.length === 0 ? (
        <GlassCard className="p-8">
          <GlassEmptyState
            title={tab === 'payable' ? 'Tidak ada hutang tercatat' : 'Tidak ada piutang tercatat'}
            description="Keuangan Anda terlihat bersih pada tab ini."
          />
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((d) => (
            <GlassCard key={d.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold">{d.person_name}</h3>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {d.title} {d.due_date ? `· Jatuh tempo ${formatShortDate(d.due_date, locale)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <GlassBadge
                    variant={
                      d.status === 'settled'
                        ? 'success'
                        : d.status === 'overdue'
                          ? 'danger'
                          : d.status === 'partial'
                            ? 'warning'
                            : 'default'
                    }
                  >
                    {d.status}
                  </GlassBadge>
                  <GlassButton variant="ghost" size="icon-sm" onClick={() => setDeleting(d)}>
                    <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                  </GlassButton>
                </div>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                <div
                  className={cn('h-full rounded-full', tab === 'payable' ? 'bg-[var(--danger)]' : 'bg-[var(--success)]')}
                  style={{ width: `${Math.min(100, d.progress_pct)}%` }}
                />
              </div>

              <div className="flex justify-between text-xs">
                <span>
                  Sisa:{' '}
                  <strong className="text-[var(--foreground)]">
                    <MoneyAmount amount={d.remaining_amount} />
                  </strong>
                </span>
                <span className="text-[var(--muted-foreground)]">
                  Terbayar <MoneyAmount amount={d.paid_amount} /> / <MoneyAmount amount={d.total_amount} />
                </span>
              </div>

              {d.status !== 'settled' ? (
                <div className="border-t border-[var(--border-subtle)] pt-3">
                  <GlassButton
                    variant="glass"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      setPaying(d)
                      setPayAmount(String(d.remaining_amount))
                      setPayWalletId(wallets[0]?.id || '')
                      setRecordTx(true)
                      setPayNotes('')
                    }}
                  >
                    <HandCoins className="h-4 w-4" />
                    {tab === 'payable' ? 'Catat Pembayaran / Cicilan' : 'Terima Pelunasan / Cicilan'}
                  </GlassButton>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--success)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Sudah lunas
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}

      <GlassSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={tab === 'payable' ? 'Catat Hutang Baru' : 'Catat Piutang Baru'}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton variant="glass" onClick={() => setCreateOpen(false)}>Batal</GlassButton>
            <GlassButton
              variant="primary"
              disabled={!personName.trim() || !title.trim() || !totalAmount || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Simpan
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Nama Orang / Lembaga *</label>
            <GlassInput placeholder="cth. Raka Wijaya, Kartu Kredit BCA" value={personName} onChange={(e) => setPersonName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Kontak (Opsional)</label>
            <GlassInput placeholder="0812-xxxx-xxxx" value={personContact} onChange={(e) => setPersonContact(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Keterangan / Judul *</label>
            <GlassInput placeholder="cth. Talangan Tiket, Cicilan Laptop" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Total Nominal *</label>
              <GlassInput type="number" min="1" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Jatuh Tempo</label>
              <GlassInput type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          <GlassTextarea rows={2} placeholder="Catatan..." value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </GlassSheet>

      <GlassSheet
        open={Boolean(paying)}
        onOpenChange={(o) => !o && setPaying(null)}
        title={`Pembayaran: ${paying?.person_name || ''}`}
        description={`Sisa nominal: Rp ${(paying?.remaining_amount || 0).toLocaleString('id-ID')}`}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton variant="glass" onClick={() => setPaying(null)}>Batal</GlassButton>
            <GlassButton
              variant="primary"
              disabled={!payAmount || Number(payAmount) <= 0 || payMutation.isPending}
              onClick={() => payMutation.mutate()}
            >
              Simpan Pembayaran
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Nominal Dibayar (IDR) *</label>
            <GlassInput type="number" min="1" max={paying?.remaining_amount} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Dompet</label>
            <select
              value={payWalletId}
              onChange={(e) => setPayWalletId(e.target.value)}
              className="glass-input h-10 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
            >
              <option value="">Tanpa dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          {payWalletId && (
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" checked={recordTx} onChange={(e) => setRecordTx(e.target.checked)} />
              Catat ke mutasi transaksi & update saldo dompet
            </label>
          )}
          <GlassInput placeholder="Catatan pembayaran" value={payNotes} onChange={(e) => setPayNotes(e.target.value)} />
        </div>
      </GlassSheet>

      <GlassConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Catatan?"
        description={`Data "${deleting?.person_name} — ${deleting?.title}" akan dihapus.`}
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={() => { if (deleting) deleteMutation.mutate(deleting.id) }}
      />
    </div>
  )
}
