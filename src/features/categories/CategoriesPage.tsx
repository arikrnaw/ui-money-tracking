import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Hash, Plus, Tag as TagIcon, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { categoriesApi, tagsApi } from '@/services/api'
import { getErrorMessage } from '@/lib/axios'
import type { CategoryType } from '@/types/api'
import { PageHeader } from '@/components/shared/page-header'
import { GlassButton, GlassCard, GlassInput } from '@/components/glass/glass-surfaces'
import { GlassBadge } from '@/components/glass/glass-data-display'

const PALETTE = ['#059669', '#0071e3', '#f97316', '#ec4899', '#8b5cf6', '#ef4444', '#eab308', '#14b8a6', '#6366f1']

export function CategoriesPage() {
  const queryClient = useQueryClient()
  const [catName, setCatName] = useState('')
  const [catType, setCatType] = useState<CategoryType>('expense')
  const [catColor, setCatColor] = useState('#059669')

  const [tagName, setTagName] = useState('')
  const [tagColor, setTagColor] = useState('#6366f1')

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
  })
  const { data: tags = [] } = useQuery({
    queryKey: ['tags'],
    queryFn: () => tagsApi.list(),
  })

  const createCatMutation = useMutation({
    mutationFn: () => categoriesApi.create({ name: catName.trim(), type: catType, color: catColor }),
    onSuccess: () => {
      toast.success('Kategori ditambahkan.')
      setCatName('')
      queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteCatMutation = useMutation({
    mutationFn: (id: string) => categoriesApi.remove(id),
    onSuccess: () => {
      toast.success('Kategori dihapus.')
      queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const createTagMutation = useMutation({
    mutationFn: () => tagsApi.create({ name: tagName.trim(), color: tagColor }),
    onSuccess: () => {
      toast.success('Tag ditambahkan.')
      setTagName('')
      queryClient.invalidateQueries({ queryKey: ['tags'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const deleteTagMutation = useMutation({
    mutationFn: (id: string) => tagsApi.remove(id),
    onSuccess: () => {
      toast.success('Tag dihapus.')
      queryClient.invalidateQueries({ queryKey: ['tags'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const incomeCats = categories.filter((c) => c.type === 'income')
  const expenseCats = categories.filter((c) => c.type === 'expense')

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kategori & Tag"
        description="Atur kategori pemasukan, pengeluaran, dan label lintas kategori sesuai gaya hidup keluarga."
      />

      {/* Quick Create Category */}
      <GlassCard className="p-5 space-y-3">
        <h2 className="font-display text-sm font-semibold">Tambah Kategori Baru</h2>
        <div className="flex flex-wrap items-center gap-3">
          <GlassInput
            placeholder="Nama kategori (cth. Kopi, Investasi Emas)"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            className="min-w-[220px] flex-1"
          />
          <select
            value={catType}
            onChange={(e) => setCatType(e.target.value as CategoryType)}
            className="glass-input h-9.5 rounded-xl px-3 text-xs text-[var(--foreground)]"
          >
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
          </select>
          <div className="flex items-center gap-1.5">
            {PALETTE.slice(0, 6).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatColor(c)}
                className="h-6 w-6 rounded-full border-2 cursor-pointer"
                style={{ background: c, borderColor: catColor === c ? 'var(--foreground)' : 'transparent' }}
              />
            ))}
          </div>
          <GlassButton
            variant="primary"
            size="sm"
            disabled={!catName.trim() || createCatMutation.isPending}
            onClick={() => createCatMutation.mutate()}
          >
            <Plus className="h-4 w-4" />
            Tambah
          </GlassButton>
        </div>
      </GlassCard>

      {/* Categories Lists */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <GlassCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold">Kategori Pengeluaran</h3>
            <GlassBadge variant="danger">{expenseCats.length}</GlassBadge>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {expenseCats.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-sm">
                  <span className="h-3 w-3 rounded-full" style={{ background: c.color }} />
                  {c.name}
                </span>
                <GlassButton variant="ghost" size="icon-sm" onClick={() => deleteCatMutation.mutate(c.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                </GlassButton>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold">Kategori Pemasukan</h3>
            <GlassBadge variant="success">{incomeCats.length}</GlassBadge>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {incomeCats.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5 text-sm">
                  <span className="h-3 w-3 rounded-full" style={{ background: c.color }} />
                  {c.name}
                </span>
                <GlassButton variant="ghost" size="icon-sm" onClick={() => deleteCatMutation.mutate(c.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                </GlassButton>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Tags Section */}
      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <TagIcon className="h-4 w-4 text-[var(--primary)]" />
          <h3 className="font-display text-sm font-semibold">Label / Tags</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <GlassInput
            placeholder="cth. mudik, reimburse, liburan"
            value={tagName}
            onChange={(e) => setTagName(e.target.value)}
            className="max-w-xs"
          />
          <GlassButton
            variant="primary"
            size="sm"
            disabled={!tagName.trim() || createTagMutation.isPending}
            onClick={() => createTagMutation.mutate()}
          >
            <Plus className="h-4 w-4" />
            Tambah Tag
          </GlassButton>
        </div>
        <div className="flex flex-wrap gap-2">
          {tags.map((tg) => (
            <span
              key={tg.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium"
            >
              <Hash className="h-3 w-3 text-[var(--primary)]" />
              {tg.name}
              <button
                type="button"
                onClick={() => deleteTagMutation.mutate(tg.id)}
                className="ml-1 text-[var(--muted-foreground)] hover:text-[var(--danger)] cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </GlassCard>
    </div>
  )
}
