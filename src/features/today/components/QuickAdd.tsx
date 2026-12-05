import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTaskActions } from '@/features/tasks'
import { cn } from '@/lib/utils'

/** Añadir tarea en línea: Enter crea, Escape limpia. Admite "~45" para estimar 45 min. */
export function QuickAdd({ day, mobile }: { day: string; mobile: boolean }) {
  const [value, setValue] = useState('')
  const { create } = useTaskActions()

  const submit = () => {
    const raw = value.trim()
    if (!raw) return
    const est = raw.match(/~(\d{1,3})\s*$/)
    const title = est ? raw.slice(0, est.index).trim() : raw
    create(title, { planned_date: day, estimate_minutes: est ? Number(est[1]) : 30 })
    setValue('')
  }

  return (
    <label
      className={cn(
        'group text-muted-foreground focus-within:border-border-strong focus-within:bg-surface-raised hover:bg-surface-overlay/60 flex items-center gap-2.5 rounded-lg border border-transparent px-2 transition-colors duration-120',
        mobile ? 'h-12' : 'h-8',
      )}
    >
      <Plus className="size-4 shrink-0" />
      <input
        data-quick-add
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit()
          if (e.key === 'Escape') {
            setValue('')
            e.currentTarget.blur()
          }
        }}
        placeholder="Añadir tarea…  (~30 para estimar minutos)"
        className={cn(
          'text-foreground placeholder:text-subtle-foreground min-w-0 flex-1 bg-transparent outline-none',
          mobile ? 'text-body-mobile' : 'text-body',
        )}
      />
    </label>
  )
}
