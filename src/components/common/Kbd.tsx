import { cn } from '@/lib/utils'

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'border-border-strong bg-surface-overlay text-micro text-muted-foreground inline-flex h-5 min-w-5 items-center justify-center rounded-sm border px-1 font-mono uppercase',
        className,
      )}
    >
      {children}
    </kbd>
  )
}
