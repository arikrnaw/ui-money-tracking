import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export const GlassDrawer = DialogPrimitive.Root
export const GlassDrawerTrigger = DialogPrimitive.Trigger
export const GlassDrawerClose = DialogPrimitive.Close

const SIZE_CLASSES = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-xl',
  xl: 'sm:max-w-2xl',
} as const

export interface GlassDrawerContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  side?: 'right' | 'left'
  size?: keyof typeof SIZE_CLASSES
  hideClose?: boolean
}

export const GlassDrawerContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  GlassDrawerContentProps
>(({ className, children, side = 'right', size = 'lg', hideClose = false, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[4px] transition-opacity duration-200" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        // Mobile: dynamic-height iOS bottom sheet respecting safe areas & virtual keyboard (100dvh)
        'glass-overlay fixed inset-x-0 bottom-0 z-50 flex h-auto max-h-[calc(100dvh-env(safe-area-inset-top,0px)-1rem)] w-full flex-col overflow-hidden rounded-t-[26px] rounded-b-none text-[var(--foreground)] focus:outline-none',
        // Desktop (sm+): floating Liquid Glass side drawer
        'sm:inset-x-auto sm:top-3 sm:bottom-3 sm:max-h-none sm:w-[calc(100vw-1.5rem)] sm:rounded-[26px]',
        SIZE_CLASSES[size],
        side === 'right' ? 'sm:right-3' : 'sm:left-3',
        className,
      )}
      {...props}
    >
      {/* Mobile Bottom-Sheet Grab Handle */}
      <div
        className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[var(--border-strong)] sm:hidden"
        aria-hidden="true"
      />
      {children}
      {!hideClose && (
        <DialogPrimitive.Close
          aria-label="Close drawer"
          className="absolute right-3.5 top-3.5 sm:right-4 sm:top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--muted-foreground)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
))
GlassDrawerContent.displayName = 'GlassDrawerContent'

export function GlassDrawerHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col space-y-0.5 border-b border-[var(--border-subtle)] px-4 py-3 pr-12 sm:space-y-1 sm:px-6 sm:py-5',
        className,
      )}
      {...props}
    />
  )
}

export const GlassDrawerTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      'font-display text-base sm:text-lg font-semibold tracking-tight text-[var(--foreground)]',
      className,
    )}
    {...props}
  />
))
GlassDrawerTitle.displayName = 'GlassDrawerTitle'

export const GlassDrawerDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-xs sm:text-sm text-[var(--muted-foreground)]', className)}
    {...props}
  />
))
GlassDrawerDescription.displayName = 'GlassDrawerDescription'

export function GlassDrawerBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-4 py-3.5 sm:px-6 sm:py-5 [-webkit-overflow-scrolling:touch]',
        className,
      )}
      {...props}
    />
  )
}

export function GlassDrawerFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border-subtle)] px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.875rem)] sm:px-6 sm:py-4',
        className,
      )}
      {...props}
    />
  )
}
