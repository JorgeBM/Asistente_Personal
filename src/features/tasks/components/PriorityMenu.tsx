import { Flag } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import type { Priority } from '@/lib/supabase/types'

export const PRIORITIES: { value: Priority; label: string; tone: string }[] = [
  { value: 3, label: 'Urgente', tone: 'text-danger' },
  { value: 2, label: 'Alta', tone: 'text-warning' },
  { value: 1, label: 'Media', tone: 'text-info' },
  { value: 0, label: 'Sin prioridad', tone: 'text-muted-foreground' },
]
export const priorityMeta = (p: Priority) => PRIORITIES.find((x) => x.value === p)!

/** Menú para cambiar la prioridad (también accesible con teclado). */
export function PriorityMenu({
  value,
  onChange,
  children,
}: {
  value: Priority
  onChange: (p: Priority) => void
  children: React.ReactNode
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        asChild
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuLabel className="text-caption text-muted-foreground">Prioridad</DropdownMenuLabel>
        {PRIORITIES.map((p) => (
          <DropdownMenuItem
            key={p.value}
            onSelect={() => onChange(p.value)}
            className={cn(value === p.value && 'bg-surface-overlay')}
          >
            <Flag className={cn('size-3.5', p.tone)} fill={p.value ? 'currentColor' : 'none'} />
            {p.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
