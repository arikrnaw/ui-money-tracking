import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Shield, Trash2, UserPlus, Users } from 'lucide-react'
import { toast } from 'sonner'
import { auditLogsApi, householdsApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { getErrorMessage } from '@/lib/axios'
import { formatShortDate } from '@/lib/format'
import { useUIStore } from '@/stores/ui.store'
import type { HouseholdRole } from '@/types/api'
import { PageHeader } from '@/components/shared/page-header'
import { AiKeyConfigCard } from '@/components/shared/ai-key-config-card'
import { GlassSheet } from '@/components/shared/glass-sheet'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassAvatar, GlassBadge } from '@/components/glass/glass-data-display'

export function HouseholdPage() {
  const queryClient = useQueryClient()
  const locale = useUIStore((s) => s.locale)
  const { activeHouseholdId, households, setHouseholds, setActiveHouseholdId } = useAuthStore()

  const activeId = activeHouseholdId || households[0]?.id || ''

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<HouseholdRole>('editor')
  const [newOpen, setNewOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCutoff, setNewCutoff] = useState('1')

  const { data: detail } = useQuery({
    queryKey: ['household', activeId],
    queryFn: () => householdsApi.detail(activeId),
    enabled: Boolean(activeId),
  })

  const { data: logsRes } = useQuery({
    queryKey: ['audit-logs', activeId],
    queryFn: () => auditLogsApi.list({ page: 1, limit: 15 }),
    enabled: Boolean(activeId),
  })

  const createHouseholdMutation = useMutation({
    mutationFn: () =>
      householdsApi.create({
        name: newName.trim(),
        monthly_cutoff_day: Number(newCutoff) || 1,
      }),
    onSuccess: async (created) => {
      const updatedList = await householdsApi.list()
      setHouseholds(updatedList)
      setActiveHouseholdId(created.id)
      queryClient.invalidateQueries()
      toast.success(`Buku kas "${created.name}" dibuat & diaktifkan!`)
      setNewOpen(false)
      setNewName('')
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const inviteMutation = useMutation({
    mutationFn: () => householdsApi.inviteMember(activeId, { email: inviteEmail.trim(), role: inviteRole }),
    onSuccess: () => {
      toast.success('Anggota keluarga berhasil ditambahkan!')
      setInviteEmail('')
      queryClient.invalidateQueries({ queryKey: ['household', activeId] })
      queryClient.invalidateQueries({ queryKey: ['audit-logs', activeId] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const removeMemberMutation = useMutation({
    mutationFn: (memberId: string) => householdsApi.removeMember(activeId, memberId),
    onSuccess: () => {
      toast.success('Anggota dihapus dari buku kas.')
      queryClient.invalidateQueries({ queryKey: ['household', activeId] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const isOwner = detail?.role === 'owner' || households.find((h) => h.id === activeId)?.role === 'owner'
  const logs = logsRes?.data || []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Keluarga & Buku Kas"
        description="Kelola buku kas pribadi atau bersama keluarga, atur hak akses (Owner, Editor, Viewer), dan pantau riwayat aktivitas."
        actions={
          <GlassButton variant="primary" size="sm" onClick={() => setNewOpen(true)}>
            <Plus className="h-4 w-4" />
            Buku Kas Baru
          </GlassButton>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Members Card */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[var(--primary)]" />
              <h2 className="font-display text-base font-semibold">{detail?.name || 'Buku Kas Aktif'}</h2>
            </div>
            <GlassBadge variant="info">
              {detail?.base_currency || 'IDR'} · Tgl Cut-Off {detail?.monthly_cutoff_day || 1}
            </GlassBadge>
          </div>

          {isOwner && (
            <div className="flex flex-wrap gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
              <GlassInput
                type="email"
                placeholder="Email anggota terdaftar (cth. pasangan@email.com)"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="min-w-[200px] flex-1"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as HouseholdRole)}
                className="glass-input h-9.5 rounded-xl px-3 text-xs text-[var(--foreground)]"
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
                <option value="owner">Owner</option>
              </select>
              <GlassButton
                variant="primary"
                size="sm"
                disabled={!inviteEmail.trim() || inviteMutation.isPending}
                onClick={() => inviteMutation.mutate()}
              >
                <UserPlus className="h-4 w-4" />
                Undang
              </GlassButton>
            </div>
          )}

          <div className="divide-y divide-[var(--border-subtle)]">
            {(detail?.members || []).map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <GlassAvatar name={m.full_name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{m.full_name}</p>
                    <p className="truncate text-xs text-[var(--muted-foreground)]">{m.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <GlassBadge variant={m.role === 'owner' ? 'success' : 'default'}>{m.role}</GlassBadge>
                  {isOwner && m.user_id !== detail?.owner_id && (
                    <GlassButton variant="ghost" size="icon-sm" onClick={() => removeMemberMutation.mutate(m.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                    </GlassButton>
                  )}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Audit Logs */}
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[var(--primary)]" />
            <h2 className="font-display text-base font-semibold">Riwayat Aktivitas Keluarga</h2>
          </div>
          {logs.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)]">Belum ada aktivitas tercatat.</p>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[var(--foreground)]">{log.action}</span>
                    <span className="text-[11px] text-[var(--muted-foreground)]">
                      {formatShortDate(log.created_at, locale)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[var(--muted-foreground)]">
                    oleh {log.actor_name || 'Sistem'} · {log.entity_type}
                  </p>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Shared Household AI Key (BYOK) */}
      <AiKeyConfigCard lockedScope="household" />

      <GlassSheet
        open={newOpen}
        onOpenChange={setNewOpen}
        title="Buat Buku Kas Baru"
        description="Pisahkan keuangan pribadi, keluarga, atau proyek khusus dalam buku kas terpisah."
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton variant="glass" onClick={() => setNewOpen(false)}>Batal</GlassButton>
            <GlassButton
              variant="primary"
              disabled={!newName.trim() || createHouseholdMutation.isPending}
              onClick={() => createHouseholdMutation.mutate()}
            >
              Buat Buku Kas
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Nama Buku Kas *</label>
            <GlassInput placeholder="cth. Kas Rumah Tangga, Tabungan Usaha" value={newName} onChange={(e) => setNewName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--muted-foreground)]">Tanggal Cut-Off Bulanan (1–28)</label>
            <GlassInput type="number" min="1" max="28" value={newCutoff} onChange={(e) => setNewCutoff(e.target.value)} />
          </div>
        </div>
      </GlassSheet>
    </div>
  )
}
