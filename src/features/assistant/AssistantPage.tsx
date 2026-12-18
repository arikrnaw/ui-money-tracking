import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  ListChecks,
  Plus,
  Repeat,
  ShoppingCart,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { assistantApi, type ReminderItem } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import { useAuthStore } from '@/stores/auth.store'
import { PageHeader } from '@/components/shared/page-header'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge, GlassSkeleton } from '@/components/glass/glass-data-display'
import { cn } from '@/lib/utils'

type TabKey = 'shopping' | 'reminders'

const REPEAT_LABELS: Record<ReminderItem['repeat_type'], string> = {
  none: 'Sekali',
  daily: 'Harian',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
}

const CHANNEL_LABELS: Record<ReminderItem['target_channel'], string> = {
  personal: 'WA Pribadi',
  group: 'Grup WA',
  both: 'Pribadi + Grup',
}

function formatRp(val: number | null | undefined): string {
  if (!val) return ''
  return `Rp ${Math.round(val).toLocaleString('id-ID')}`
}

function formatWibDateTime(iso: string): string {
  try {
    return `${new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))} WIB`
  } catch {
    return iso
  }
}

function defaultTomorrowMorning(): string {
  const dt = new Date(Date.now() + 60 * 60 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:00`
}

export function AssistantPage() {
  const qc = useQueryClient()
  const activeHouseholdId = useAuthStore((s) => s.activeHouseholdId)
  const [tab, setTab] = useState<TabKey>('shopping')

  // Shopping form
  const [itemName, setItemName] = useState('')
  const [itemQty, setItemQty] = useState('')
  const [itemCategory, setItemCategory] = useState('Dapur')
  const [itemEstPrice, setItemEstPrice] = useState('')

  // Reminder form
  const [remTitle, setRemTitle] = useState('')
  const [remAt, setRemAt] = useState(defaultTomorrowMorning)
  const [remRepeat, setRemRepeat] = useState<ReminderItem['repeat_type']>('none')
  const [remChannel, setRemChannel] = useState<ReminderItem['target_channel']>('personal')
  const [remNotes, setRemNotes] = useState('')

  const shoppingQuery = useQuery({
    queryKey: ['assistant', 'shopping', activeHouseholdId],
    queryFn: () => assistantApi.listShopping(),
  })

  const remindersQuery = useQuery({
    queryKey: ['assistant', 'reminders', activeHouseholdId],
    queryFn: () => assistantApi.listReminders(),
  })

  const addShoppingMut = useMutation({
    mutationFn: () =>
      assistantApi.addShopping({
        name: itemName.trim(),
        quantity: itemQty.trim() || null,
        category: itemCategory.trim() || 'Belanja',
        estimated_price: itemEstPrice ? Number(itemEstPrice) : null,
      }),
    onSuccess: () => {
      setItemName('')
      setItemQty('')
      setItemEstPrice('')
      toast.success('Barang ditambahkan ke daftar belanja keluarga!')
      qc.invalidateQueries({ queryKey: ['assistant', 'shopping'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const toggleShoppingMut = useMutation({
    mutationFn: ({ id, is_checked }: { id: string; is_checked: boolean }) =>
      assistantApi.updateShopping(id, { is_checked }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assistant', 'shopping'] }),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteShoppingMut = useMutation({
    mutationFn: (id: string) => assistantApi.deleteShopping(id),
    onSuccess: () => {
      toast.success('Item belanja dihapus.')
      qc.invalidateQueries({ queryKey: ['assistant', 'shopping'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const clearCheckedMut = useMutation({
    mutationFn: () => assistantApi.clearCheckedShopping(),
    onSuccess: (res) => {
      toast.success(`${res.cleared} barang yang sudah dibeli dibersihkan.`)
      qc.invalidateQueries({ queryKey: ['assistant', 'shopping'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const createRemMut = useMutation({
    mutationFn: () =>
      assistantApi.createReminder({
        title: remTitle.trim(),
        remind_at: remAt,
        repeat_type: remRepeat,
        target_channel: remChannel,
        notes: remNotes.trim() || null,
      }),
    onSuccess: () => {
      setRemTitle('')
      setRemNotes('')
      toast.success('Pengingat disimpan! Akan dikirim otomatis ke WA & Push HP tepat waktu.')
      qc.invalidateQueries({ queryKey: ['assistant', 'reminders'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const updateRemMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReminderItem['status'] }) =>
      assistantApi.updateReminder(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assistant', 'reminders'] }),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteRemMut = useMutation({
    mutationFn: (id: string) => assistantApi.deleteReminder(id),
    onSuccess: () => {
      toast.success('Pengingat dihapus.')
      qc.invalidateQueries({ queryKey: ['assistant', 'reminders'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const shopping = shoppingQuery.data
  const shoppingItems = shopping?.items || []
  const reminders = remindersQuery.data || []
  const pendingRemCount = reminders.filter((r) => r.status === 'pending').length

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pengingat & Belanja Keluarga"
        description="Tersinkron penuh dengan Bot WhatsApp, Voice Note WA, & Siri — tambah lewat chat atau langsung centang di sini."
      />

      {/* Tip Strip */}
      <GlassCard className="p-3.5 flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
        <Sparkles className="h-4 w-4 shrink-0 text-[var(--primary)]" />
        <span>
          Bisa langsung lewat WA/VN:{' '}
          <strong className="text-[var(--foreground)]">&ldquo;tambah daftar belanja: telur 1kg, kopi, sabun&rdquo;</strong>{' '}
          atau{' '}
          <strong className="text-[var(--foreground)]">&ldquo;ingetin besok jam 09.00 bayar pajak motor&rdquo;</strong>
        </span>
      </GlassCard>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('shopping')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer',
            tab === 'shopping'
              ? 'bg-[var(--primary)] text-white shadow-sm'
              : 'glass-input text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
          )}
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          Daftar Belanja
          {(shopping?.summary.unchecked ?? 0) > 0 && (
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
              {shopping?.summary.unchecked}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab('reminders')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer',
            tab === 'reminders'
              ? 'bg-[var(--primary)] text-white shadow-sm'
              : 'glass-input text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
          )}
        >
          <BellRing className="h-3.5 w-3.5" />
          Pengingat Bebas (WA &amp; Push)
          {pendingRemCount > 0 && (
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
              {pendingRemCount}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: DAFTAR BELANJA KELUARGA */}
      {tab === 'shopping' && (
        <div className="space-y-4">
          <GlassCard className="p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <Plus className="h-4 w-4 text-[var(--primary)]" />
              Tambah Barang Belanja
            </h2>
            <form
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
              onSubmit={(e) => {
                e.preventDefault()
                if (!itemName.trim()) return
                addShoppingMut.mutate()
              }}
            >
              <GlassInput
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Nama barang (cth: Telur ayam, Sabun cuci)..."
                className="sm:col-span-5"
              />
              <GlassInput
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                placeholder="Jumlah (cth: 1 kg)"
                className="sm:col-span-2"
              />
              <select
                value={itemCategory}
                onChange={(e) => setItemCategory(e.target.value)}
                className="glass-input h-10 rounded-xl px-3 text-xs text-[var(--foreground)] sm:col-span-2"
              >
                <option value="Dapur">Dapur</option>
                <option value="Sembako">Sembako</option>
                <option value="Toiletries">Toiletries</option>
                <option value="Rumah Tangga">Rumah Tangga</option>
                <option value="Anak & Bayi">Anak &amp; Bayi</option>
                <option value="Belanja">Lainnya</option>
              </select>
              <GlassInput
                type="number"
                min={0}
                value={itemEstPrice}
                onChange={(e) => setItemEstPrice(e.target.value)}
                placeholder="Estimasi Rp"
                className="sm:col-span-2"
              />
              <GlassButton
                type="submit"
                variant="primary"
                size="sm"
                disabled={!itemName.trim() || addShoppingMut.isPending}
                className="h-10 sm:col-span-1"
              >
                <Plus className="h-4 w-4" />
              </GlassButton>
            </form>
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--foreground)]">
                  Belum dibeli: {shopping?.summary.unchecked ?? 0}
                </span>
                <span className="text-[var(--muted-foreground)]">·</span>
                <span className="text-[var(--muted-foreground)]">
                  Selesai: {shopping?.summary.checked ?? 0}
                </span>
                {(shopping?.summary.estimated_remaining ?? 0) > 0 && (
                  <>
                    <span className="text-[var(--muted-foreground)]">·</span>
                    <span className="font-semibold text-[var(--primary)]">
                      Estimasi sisa: {formatRp(shopping?.summary.estimated_remaining)}
                    </span>
                  </>
                )}
              </div>
              {(shopping?.summary.checked ?? 0) > 0 && (
                <GlassButton
                  variant="glass"
                  size="sm"
                  disabled={clearCheckedMut.isPending}
                  onClick={() => clearCheckedMut.mutate()}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Bersihkan Selesai
                </GlassButton>
              )}
            </div>

            {shoppingQuery.isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <GlassSkeleton key={i} className="h-12 rounded-xl" />
                ))}
              </div>
            ) : shoppingItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-10 text-center">
                <ListChecks className="mx-auto h-8 w-8 text-[var(--muted-foreground)]/60" />
                <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Daftar belanja kosong</p>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Tambahkan barang di atas atau cukup chat WA ke bot!
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]/70">
                {shoppingItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleShoppingMut.mutate({ id: item.id, is_checked: !item.is_checked })}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                    >
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                          item.is_checked
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-[var(--border-strong)] bg-[var(--surface-subtle)]',
                        )}
                      >
                        {item.is_checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            'text-sm font-medium break-words',
                            item.is_checked
                              ? 'line-through text-[var(--muted-foreground)]'
                              : 'text-[var(--foreground)]',
                          )}
                        >
                          {item.name}
                          {item.quantity && (
                            <span className="ml-1.5 text-xs font-normal text-[var(--muted-foreground)]">
                              ({item.quantity})
                            </span>
                          )}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--muted-foreground)]">
                          <span>{item.category}</span>
                          {item.estimated_price ? (
                            <>
                              <span>·</span>
                              <span className="font-medium text-[var(--foreground)]">
                                {formatRp(item.estimated_price)}
                              </span>
                            </>
                          ) : null}
                          {item.created_by_name && (
                            <>
                              <span>·</span>
                              <span>oleh {item.created_by_name.split(' ')[0]}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteShoppingMut.mutate(item.id)}
                      className="shrink-0 rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* TAB 2: PENGINGAT BEBAS */}
      {tab === 'reminders' && (
        <div className="space-y-4">
          <GlassCard className="p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
              <BellRing className="h-4 w-4 text-[var(--primary)]" />
              Buat Pengingat Baru (Terkirim ke WA &amp; Push HP)
            </h2>
            <form
              className="grid grid-cols-1 gap-3 sm:grid-cols-12"
              onSubmit={(e) => {
                e.preventDefault()
                if (!remTitle.trim() || !remAt) return
                createRemMut.mutate()
              }}
            >
              <GlassInput
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="Apa yang perlu diingatkan? (cth: Servis motor, Bayar pajak STNK)"
                className="sm:col-span-4"
              />
              <GlassInput
                type="datetime-local"
                value={remAt}
                onChange={(e) => setRemAt(e.target.value)}
                className="sm:col-span-3"
              />
              <select
                value={remRepeat}
                onChange={(e) => setRemRepeat(e.target.value as ReminderItem['repeat_type'])}
                className="glass-input h-10 rounded-xl px-3 text-xs text-[var(--foreground)] sm:col-span-2"
              >
                <option value="none">Sekali</option>
                <option value="daily">Rutin Harian</option>
                <option value="weekly">Rutin Mingguan</option>
                <option value="monthly">Rutin Bulanan</option>
                <option value="yearly">Rutin Tahunan</option>
              </select>
              <select
                value={remChannel}
                onChange={(e) => setRemChannel(e.target.value as ReminderItem['target_channel'])}
                className="glass-input h-10 rounded-xl px-3 text-xs text-[var(--foreground)] sm:col-span-2"
              >
                <option value="personal">WA Pribadi</option>
                <option value="group">Grup WA</option>
                <option value="both">Pribadi + Grup</option>
              </select>
              <GlassButton
                type="submit"
                variant="primary"
                size="sm"
                disabled={!remTitle.trim() || !remAt || createRemMut.isPending}
                className="h-10 sm:col-span-1"
              >
                <Plus className="h-4 w-4" />
              </GlassButton>
              <GlassInput
                value={remNotes}
                onChange={(e) => setRemNotes(e.target.value)}
                placeholder="Catatan tambahan (opsional)..."
                className="sm:col-span-12"
              />
            </form>
          </GlassCard>

          <GlassCard className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">Daftar Pengingat</h3>
            {remindersQuery.isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <GlassSkeleton key={i} className="h-14 rounded-xl" />
                ))}
              </div>
            ) : reminders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-10 text-center">
                <Clock className="mx-auto h-8 w-8 text-[var(--muted-foreground)]/60" />
                <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Belum ada pengingat</p>
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Buat pengingat di atas atau kirim VN/chat di WA: &ldquo;ingetin besok jam 8 pagi...&rdquo;
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]/70">
                {reminders.map((r) => {
                  const isPending = r.status === 'pending'
                  return (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              'text-sm font-semibold break-words',
                              !isPending && 'line-through text-[var(--muted-foreground)]',
                            )}
                          >
                            {r.title}
                          </span>
                          <GlassBadge
                            tone={isPending ? 'info' : r.status === 'done' || r.status === 'sent' ? 'success' : 'neutral'}
                            showIcon={false}
                          >
                            {r.status === 'pending'
                              ? 'Terjadwal'
                              : r.status === 'sent'
                                ? 'Terkirim'
                                : r.status === 'done'
                                  ? 'Selesai'
                                  : 'Batal'}
                          </GlassBadge>
                          {r.repeat_type !== 'none' && (
                            <GlassBadge tone="warning" showIcon={false}>
                              <Repeat className="mr-1 inline h-3 w-3" />
                              {REPEAT_LABELS[r.repeat_type]}
                            </GlassBadge>
                          )}
                          <GlassBadge tone="neutral" showIcon={false}>
                            {CHANNEL_LABELS[r.target_channel] || 'WA Pribadi'}
                          </GlassBadge>
                        </div>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          <Clock className="mr-1 inline h-3 w-3" />
                          {formatWibDateTime(r.remind_at)}
                          {r.notes ? ` · ${r.notes}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isPending && (
                          <GlassButton
                            variant="glass"
                            size="sm"
                            onClick={() => updateRemMut.mutate({ id: r.id, status: 'done' })}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                            Selesai
                          </GlassButton>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteRemMut.mutate(r.id)}
                          className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                          aria-label={`Hapus pengingat ${r.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  )
}
