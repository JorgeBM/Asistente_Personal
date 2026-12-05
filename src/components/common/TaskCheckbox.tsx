import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import type { Priority } from '@/lib/supabase/types'

const ring: Record<Priority, string> = {
  0: 'border-border-strong',
  1: 'border-info/70',
  2: 'border-warning/80',
  3: 'border-danger',
}

/** Casilla circular con check animado (200 ms). */
export function TaskCheckbox({
  checked,
  priority = 0,
  onToggle,
  size = 'md',
}: {
  checked: boolean
  priority?: Priority
  onToggle: () => void
  size?: 'md' | 'lg'
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={checked ? 'Marcar como pendiente' : 'Completar tarea'}
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className={cn(
        'group/check relative flex shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-120',
        size === 'md' ? 'size-4' : 'size-5',
        checked ? 'border-success bg-success' : cn(ring[priority], 'hover:bg-surface-overlay'),
        // Área táctil ampliada sin cambiar el tamaño visual
        "before:absolute before:-inset-3 before:content-['']",
      )}
    >
      <svg
        viewBox="0 0 16 16"
        className={cn('text-background', size === 'md' ? 'size-3' : 'size-3.5')}
        aria-hidden
      >
        <motion.path
          d="M3.5 8.5 L6.5 11.5 L12.5 4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        />
      </svg>
    </button>
  )
}
