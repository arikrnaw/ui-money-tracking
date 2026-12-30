import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Banknote, CreditCard, Landmark, Pencil, Plus, Scale, Smartphone, Trash2, TrendingUp, Wallet as WalletIcon } from 'lucide-react'
import { toast } from 'sonner'
import { walletsApi } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import type { Wallet, WalletType } from '@/types/api'
import { PageHeader } from '@/components/shared/page-header'
import { MoneyAmount } from '@/components/shared/money-amount'
import { GlassSheet } from '@/components/shared/glass-sheet'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassSkeleton } from '@/components/glass/glass-data-display'
import { GlassConfirmDialog } from '@/components/glass/glass-confirm-dialog'

const TYPE_META: Record<WalletType, { label: string; icon: typeof WalletIcon }> = {
  cash: { label: 'Tunai', icon: Banknote },
  bank: { label: 'Bank', icon: Landmark },
  ewallet: { label: 'E-Wallet', icon: Smartphone },
  credit_card: { label: 'Kartu Kredit', icon: CreditCard },
  investment: { label: 'Investasi', icon: TrendingUp },
  savings: { label: 'Tabungan', icon: WalletIcon },
}

const COLORS = ['#059669', '#0071e3', '#7c3aed', '#d97706', '#e11d48', '#0d9488', '#4f46e5']

export function WalletsPage() {
  const queryClient = useQueryClient()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<Wallet | null>(null)
  const [adjusting, setAdjusting] = useState<Wallet | null>(null)
  const [deleting, setDeleting] = useState<Wallet | null>(null)

  const [name, setName] = useState('')
  const [type, setType] = useState<WalletType>('bank')
  const [initialBalance, setInitialBalance] = useState('0')
  const [color, setColor] = useState('#059669')
  const [accountMask, setAccountMask] = useState('')
  const [includeNetWorth, setIncludeNetWorth] = useState(true)

  const [targetBalance, setTargetBalance] = useState('')
  const [adjustNotes, setAdjustNotes] = useState('')

  const { data: walletsRes, isLoading } = useQuery({
    queryKey: ['wallets', 'active'],
    queryFn: () => walletsApi.list({ include_archived: false }),
  })
  const { data: summary } = useQuery({
    queryKey: ['wallets', 'summary'],
    queryFn: () => walletsApi.summary(),
  })

  const openCreate = () => {
    setEditing(null)
    setName('')
    setType('bank')
    setInitialBalance('0')
    setColor('#059669')
    setAccountMask('')
    setIncludeNetWorth(true)
    setDrawerOpen(true)
  }

  const openEdit = (w: Wallet) => {
    setEditing(w)
    setName(w.name)
    setType(w.type)
    setInitialBalance(String(w.current_balance))
    setColor(w.color)
    setAccountMask(w.account_number_masked || '')
    setIncludeNetWorth(w.include_in_net_worth)
    setDrawerOpen(true)
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editing) {
        return walletsApi.update(editing.id, {
          name: name.trim(),
          type,
          color,
          account_number_masked: accountMask.trim() || null,
          include_in_net_worth: includeNetWorth,
        })
      }
      return walletsApi.create({
        name: name.trim(),
        type,
        initial_balance: Number(initialBalance) || 0,
        color,
        account_number_masked: accountMask.trim() || null,
        include_in_net_worth: includeNetWorth,
      })
    },
    onSuccess: () => {
      toast.success(editing ? 'Dompet diperbarui.' : 'Dompet baru berhasil dibuat.')
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setDrawerOpen(false)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const adjustMutation = useMutation({
    mutationFn: () =>
      walletsApi.adjust(adjusting!.id, {
        target_balance: Number(targetBalance),
        notes: adjustNotes.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Saldo dompet berhasil direkonsiliasi.')
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setAdjusting(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => walletsApi.remove(id),
    onSuccess: () => {
      toast.success('Dompet dihapus.')
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      setDeleting(null)
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const wallets = walletsRes?.data || []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dompet & Rekening"
        description="Kelola seluruh akun bank, e-wallet, uang tunai, kartu kredit, dan portofolio investasi Anda."
        actions={
          <GlassButton variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Dompet
          </GlassButton>
        }
      />

      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <GlassCard className="p-5">
            <p className="text-xs text-[var(--muted-foreground)]">Kekayaan Bersih (Net Worth)</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--foreground)]">
              <MoneyAmount amount={summary.net_worth} />
            </p>
          </GlassCard>
          <GlassCard className="p-5">
            <p className="text-xs text-[var(--muted-foreground)]">Total Aset Positif</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--success)]">
              <MoneyAmount amount={summary.total_assets} />
            </p>
          </GlassCard>
          <GlassCard className="p-5">
            <p className="text-xs text-[var(--muted-foreground)]">Total Liabilitas / Kredit</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--danger)]">
              <MoneyAmount amount={summary.total_liabilities} />
            </p>
          </GlassCard>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <GlassSkeleton key={i} className="h-44 rounded-[22px]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wallets.map((w) => {
            const meta = TYPE_META[w.type] || TYPE_META.bank
            const Icon = meta.icon
            return (
              <GlassCard key={w.id} className="relative overflow-hidden p-5">
                <div
                  className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-20 blur-2xl"
                  style={{ background: w.color }}
                />
                <div className="relative flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
                      style={{ background: w.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-semibold">{w.name}</h3>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {meta.label} {w.account_number_masked ? `· ${w.account_number_masked}` : ''}
                      </p>
                    </div>
                  </div>
                  <GlassBadge variant={w.include_in_net_worth ? 'success' : 'default'}>
                    {w.include_in_net_worth ? 'Net Worth' : 'Terpisah'}
                  </GlassBadge>
                </div>

                <div className="mt-5">
                  <p className="text-[11px] uppercase tracking-wider text-[var(--muted-foreground)]">Saldo Saat Ini</p>
                  <p className="mt-1 font-display text-2xl font-bold tracking-tight">
                    <MoneyAmount amount={w.current_balance} currency={w.currency} />
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-end gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                  <GlassButton
                    variant="glass"
                    size="sm"
                    onClick={() => {
                      setAdjusting(w)
                      setTargetBalance(String(w.current_balance))
                      setAdjustNotes('')
                    }}
                  >
                    <Scale className="h-3.5 w-3.5" />
                    Sesuaikan Saldo
                  </GlassButton>
                  <GlassButton variant="ghost" size="icon-sm" onClick={() => openEdit(w)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </GlassButton>
                  <GlassButton variant="ghost" size="icon-sm" onClick={() => setDeleting(w)}>
                    <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                  </GlassButton>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}

      {/* Create/Edit Wallet Drawer */}
      <GlassSheet
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={editing ? 'Ubah Dompet' : 'Tambah Dompet Baru'}
        description="Atur jenis akun, warna kartu, dan saldo awal."
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton variant="glass" onClick={() => setDrawerOpen(false)}>
              Batal
            </GlassButton>
            <GlassButton variant="primary" disabled={!name.trim() || saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              {saveMutation.isPending ? 'Menyimpan...' : 'Simpan'}
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Nama Dompet *</label>
            <GlassInput placeholder="cth. BCA Utama, OVO, Cash" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Tipe Akun</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as WalletType)}
              className="glass-input h-10 w-full rounded-xl px-3 text-sm text-[var(--foreground)]"
            >
              {Object.entries(TYPE_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          {!editing && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">Saldo Awal (IDR)</label>
              <GlassInput type="number" value={initialBalance} onChange={(e) => setInitialBalance(e.target.value)} />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Nomor Akun Tersamar (Opsional)</label>
            <GlassInput placeholder="cth. •••• 4821" value={accountMask} onChange={(e) => setAccountMask(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Warna Kartu</label>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="h-7 w-7 rounded-full border-2 transition-transform cursor-pointer"
                  style={{
                    background: c,
                    borderColor: color === c ? 'var(--foreground)' : 'transparent',
                    transform: color === c ? 'scale(1.12)' : 'scale(1)',
                  }}
                />
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--foreground)] cursor-pointer">
            <input
              type="checkbox"
              checked={includeNetWorth}
              onChange={(e) => setIncludeNetWorth(e.target.checked)}
              className="rounded"
            />
            Hitung dalam total Kekayaan Bersih (Net Worth)
          </label>
        </div>
      </GlassSheet>

      {/* Adjust Balance Drawer */}
      <GlassSheet
        open={Boolean(adjusting)}
        onOpenChange={(o) => !o && setAdjusting(null)}
        title={`Rekonsiliasi Saldo: ${adjusting?.name || ''}`}
        description="Saldo aktual diperbarui langsung tanpa mengubah laporan Pemasukan / Pengeluaran bulanan."
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton variant="glass" onClick={() => setAdjusting(null)}>
              Batal
            </GlassButton>
            <GlassButton variant="primary" disabled={adjustMutation.isPending} onClick={() => adjustMutation.mutate()}>
              {adjustMutation.isPending ? 'Memproses...' : 'Terapkan Saldo'}
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs">
            Saldo tercatat saat ini:{' '}
            <strong className="text-[var(--foreground)]">
              <MoneyAmount amount={adjusting?.current_balance || 0} />
            </strong>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Saldo Aktual Baru (IDR)</label>
            <GlassInput type="number" value={targetBalance} onChange={(e) => setTargetBalance(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Alasan / Catatan</label>
            <GlassInput placeholder="cth. Penyesuaian mutasi bank" value={adjustNotes} onChange={(e) => setAdjustNotes(e.target.value)} />
          </div>
        </div>
      </GlassSheet>

      <GlassConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus Dompet?"
        description={`Dompet "${deleting?.name}" akan dihapus dari daftar aktif.`}
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={() => { if (deleting) deleteMutation.mutate(deleting.id) }}
      />
    </div>
  )
}
