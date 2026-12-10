import { useUIStore } from '@/stores/ui.store'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface MoneyAmountProps {
  amount: number
  currency?: string
  compact?: boolean
  signed?: boolean
  colored?: boolean
  className?: string
}

export function MoneyAmount({
  amount,
  currency = 'IDR',
  compact = false,
  signed = false,
  colored = false,
  className,
}: MoneyAmountProps) {
  const privacyMode = useUIStore((s) => s.privacyMode)

  const colorClass = colored
    ? amount > 0
      ? 'text-[var(--success)]'
      : amount < 0
        ? 'text-[var(--danger)]'
        : 'text-[var(--foreground)]'
    : undefined

  if (privacyMode) {
    return (
      <span className={cn('font-mono tabular-nums tracking-wider select-none', colorClass, className)}>
        {currency === 'IDR' ? 'Rp •••••••' : `${currency} •••••`}
      </span>
    )
  }

  const prefix = signed && amount > 0 ? '+' : ''
  return (
    <span className={cn('tabular-nums', colorClass, className)}>
      {prefix}
      {formatCurrency(amount, currency, compact)}
    </span>
  )
}
