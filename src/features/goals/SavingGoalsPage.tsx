import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDownCircle, ArrowUpCircle, Plus, Target, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { goalsApi, walletsApi } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { formatShortDate } from '@/lib/format'
import { useUIStore } from '@/stores/ui.store'
import type { SavingGoal } from '@/types/api'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { GlassSheet } from '@/components/shared/glass-sheet'
import { GlassButton, GlassCard, GlassInput, GlassTextarea } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassEmptyState, GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'

const COLORS = ['#059669', '#0071e3', '#7c3aed', '#d97706', '#e11d48', '#0d9488']

export function SavingGoalsPage() {
  const queryClient = useQueryClient()
  const locale = useUIStore((s) => s.locale)

  const [createOpen, setCreateOpen] = useState(false)
  const [contributing, setContributing] = useState<{ goal: SavingGoal; type: 'deposit' | 'withdraw' } | null>(null)
  const [deleting, setDeleting] = useState<SavingGoal | null>(null)

  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [currentAmount, setCurrentAmount] = useState('0')
  const [targetDate, setTargetDate] = useState('')
  const [linkedWalletId, setLinkedWalletId] = useState('')
  const [color, setColor] = useState('#059669')
  const [notes, setNotes] = useState('')

  const [contribAmount, setContribAmount] = useState('')
  const [contribWalletId, setContribWalletId] = useState('')
  const [recordTx, setRecordTx] = useState(true)
  const [contribNotes, setContribNotes] = useState('')

  const { data: res, isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => goalsApi.list(),
  })
  const { data: walletsRes } = useQuery({
    queryKey: ['wallets', 'active'],
    queryFn: () => walletsApi.list({ include_archived: false }),
  })

  const createMutation = useMutation({
    mutationFn: () =>
      goalsApi.create({
        name: name.trim(),
        target_amount: Number(targetAmount),
        current_amount: Number(currentAmount) || 0,
        target_date: targetDate || null,
        linked_wallet_id: linkedWalletId || null,
        color,
        notes: notes.trim() || null,
      }),
    onSuccess: () => {
      toast.success('Target tabungan dibuat!')
      queryClient.invalidateQueries({ queryKey: ['goals'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setCreateOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const contribMutation = useMutation({
    mutationFn: () =>
      goalsApi.contribute(contributing!.goal.id, {
        type: contributing!.type,
        amount: Number(contribAmount),
        wallet_id: contribWalletId || null,
        record_transaction: recordTx && Boolean(contribWalletId),
        notes: contribNotes.trim() || null,
      }),
    onSuccess: () => {
      toast.success(contributing?.type === 'deposit' ? 'Setoran tabungan dicatat!' : 'Penarikan tabungan dicatat!')
      queryClient.invalidateQueries({ queryKey: ['goals'] })
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setContributing(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => goalsApi.remove(id),
    onSuccess: () => {
      toast.success('Target tabungan dihapus.')
      queryClient.invalidateQueries({ queryKey: ['goals'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setDeleting(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const goals = res?.data || []
  const wallets = walletsRes?.data || []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Target Tabungan (Saving Goals)"
        description="Wujudkan dana darurat, pendidikan anak, hingga liburan keluarga dengan pelacakan progres otomatis."
        actions={
          <GlassButton
            variant="primary"
            size="sm"
            onClick={() => {
              setName('')
              setTargetAmount('')
              setCurrentAmount('0')
              setTargetDate('')
              setLinkedWalletId('')
              setNotes('')
              setCreateOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Target
          </GlassButton>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <GlassSkeleton key={i} className="h-52 rounded-[22px]" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <GlassCard className="p-8">
          <GlassEmptyState
            title="Belum ada target tabungan"
            description="Mulai buat target dana darurat atau impian finansial Anda."
            action={
              <GlassButton variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Buat Target Pertama
              </GlassButton>
            }
          />
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {goals.map((g) => (
            <GlassCard key={g.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
                    style={{ background: g.color }}
                  >
                    <Target className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-base font-semibold">{g.name}</h3>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {g.target_date ? `Target ${formatShortDate(g.target_date, locale)}` : 'Tanpa tenggat'}
                      {g.linked_wallet_name ? ` · ${g.linked_wallet_name}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <GlassBadge variant={g.status === 'completed' ? 'success' : 'info'}>
                    {g.progress_pct}%
                  </GlassBadge>
                  <GlassButton variant="ghost" size="icon-sm" onClick={() => setDeleting(g)}>
                    <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                  </GlassButton>
                </div>
              </div>

              <div className="space-y-2">
                <div className="h-3 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, g.progress_pct)}%`, background: g.color }}
                  />
                </div>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-display text-base font-bold">
                    <MoneyAmount amount={g.current_amount} />
                  </span>
                  <span className="text-[var(--muted-foreground)]">
                    Target <MoneyAmount amount={g.target_amount} />
                  </span>
                </div>
              </div>

              {g.notes && <p className="text-xs text-[var(--muted-foreground)]">{g.notes}</p>}

              <div className="flex gap-2 border-t border-[var(--border-subtle)] pt-3">
                <GlassButton
                  variant="primary"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setContributing({ goal: g, type: 'deposit' })
                    setContribAmount('')
                    setContribWalletId(g.linked_wallet_id || wallets[0]?.id || '')
                    setRecordTx(true)
                    setContribNotes('')
                  }}
                >
                  <ArrowDownCircle className="h-4 w-4" />
                  Setor
                </GlassButton>
                <GlassButton
                  variant="glass"
                  size="sm"
                  className="flex-1"
                  disabled={g.current_amount <= 0}
                  onClick={() => {
                    setContributing({ goal: g, type: 'withdraw' })
                    setContribAmount('')
                    setContribWalletId(g.linked_wallet_id || wallets[0]?.id || '')
                    setRecordTx(true)
                    setContribNotes('')
                  }}
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  Tarik
                </GlassButton>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Create Goal Sheet */}
      <GlassSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Buat Target Tabungan Baru"
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton variant="glass" onClick={() => setCreateOpen(false)}>Batal</GlassButton>
            <GlassButton
              variant="primary"
              disabled={!name.trim() || !targetAmount || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Simpan
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Nama Target *</label>
            <GlassInput placeholder="cth. Dana Darurat, DP Rumah" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Target Nominal *</label>
              <GlassInput type="number" min="1" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Saldo Terkumpul Awal</label>
              <GlassInput type="number" min="0" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Tanggal Target</label>
              <GlassInput type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Dompet Terkait</label>
              <select
                value={linkedWalletId}
                onChange={(e) => setLinkedWalletId(e.target.value)}
                className="glass-input h-10 w-full rounded-xl px-3 text-xs text-[var(--foreground)]"
              >
                <option value="">Opsional</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="h-7 w-7 rounded-full border-2 cursor-pointer"
                style={{ background: c, borderColor: color === c ? 'var(--foreground)' : 'transparent' }}
              />
            ))}
          </div>
          <GlassTextarea rows={2} placeholder="Catatan..." value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </GlassSheet>

      {/* Contribute Sheet */}
      <GlassSheet
        open={Boolean(contributing)}
        onOpenChange={(o) => !o && setContributing(null)}
        title={contributing?.type === 'deposit' ? `Setor ke ${contributing.goal.name}` : `Tarik dari ${contributing?.goal.name}`}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton variant="glass" onClick={() => setContributing(null)}>Batal</GlassButton>
            <GlassButton
              variant="primary"
              disabled={!contribAmount || Number(contribAmount) <= 0 || contribMutation.isPending}
              onClick={() => contribMutation.mutate()}
            >
              Konfirmasi
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Nominal (IDR) *</label>
            <GlassInput type="number" min="1" value={contribAmount} onChange={(e) => setContribAmount(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Dompet Sumber / Tujuan</label>
            <select
              value={contribWalletId}
              onChange={(e) => setContribWalletId(e.target.value)}
              className="glass-input h-10 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
            >
              <option value="">Tanpa dompet (catat progres saja)</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          {contribWalletId && (
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" checked={recordTx} onChange={(e) => setRecordTx(e.target.checked)} />
              Catat mutasi transaksi & perbarui saldo dompet otomatis
            </label>
          )}
          <GlassInput placeholder="Catatan (opsional)" value={contribNotes} onChange={(e) => setContribNotes(e.target.value)} />
        </div>
      </GlassSheet>

      <GlassConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Target Tabungan?"
        description={`Target "${deleting?.name}" akan dihapus.`}
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={() => { if (deleting) deleteMutation.mutate(deleting.id) }}
      />
    </div>
  )
}
