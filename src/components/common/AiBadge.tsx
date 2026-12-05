import { cn } from '@/lib/utils'

/** Marca de todo lo generado por IA (CLAUDE.md §5.6). */
export function AiBadge({ className, label = 'IA' }: { className?: string; label?: string }) {
  return (
    <span
      className={cn(
        'bg-ai/12 text-micro text-ai inline-flex items-center gap-0.5 rounded-sm px-1 font-medium',
        className,
      )}
    >
      <span aria-hidden>✦</span>
      {label}
    </span>
  )
}
