import type { ReactNode } from 'react'
import {
  GlassDrawer,
  GlassDrawerBody,
  GlassDrawerContent,
  GlassDrawerDescription,
  GlassDrawerFooter,
  GlassDrawerHeader,
  GlassDrawerTitle,
} from '@/components/glass/glass-drawer'

interface GlassSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  className?: string
}

export function GlassSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: GlassSheetProps) {
  return (
    <GlassDrawer open={open} onOpenChange={onOpenChange}>
      <GlassDrawerContent className={className}>
        <GlassDrawerHeader>
          <GlassDrawerTitle>{title}</GlassDrawerTitle>
          {description && <GlassDrawerDescription>{description}</GlassDrawerDescription>}
        </GlassDrawerHeader>
        <GlassDrawerBody>{children}</GlassDrawerBody>
        {footer && <GlassDrawerFooter>{footer}</GlassDrawerFooter>}
      </GlassDrawerContent>
    </GlassDrawer>
  )
}
