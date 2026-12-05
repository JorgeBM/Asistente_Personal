import { useMemo } from 'react'
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { Flag } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useDailyLoad } from '@/features/calendar'
import { loadClasses, loadLabels } from '@/lib/ui/colors'
import { fmt, formatDuration, toDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'
import { cn } from '@/lib/utils'
import type { Milestone } from '@/lib/supabase/types'

/** Mapa de calor de carga diaria del mes (CLAUDE.md §5.2), con hitos marcados. */
export function LoadHeatmap({ month, milestones }: { month: Date; milestones: Milestone[] }) {
  const { load, capacity } = useDailyLoad()
  const { setSelectedDate, setCalendarMode } = useUi()
  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
      }),
    [month],
  )
  const milestonesByDay = useMemo(() => {
    const m = new Map<string, Milestone[]>()
    milestones.forEach((x) => m.set(x.due_date, [...(m.get(x.due_date) ?? []), x]))
    return m
  }, [milestones])

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-7 gap-1.5">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
          <span key={d} className="text-micro text-subtle-foreground text-center font-medium">
            {d}
          </span>
        ))}
        {days.map((d) => {
          const key = toDateString(d)
          const l = load.get(key)
          const level = l?.level ?? 0
          const ms = milestonesByDay.get(key) ?? []
          const inMonth = isSameMonth(d, month)
          return (
            <Tooltip key={key}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  disabled={!inMonth}
                  onClick={() => {
                    setSelectedDate(key)
                    setCalendarMode('day')
                  }}
                  className={cn(
                    'relative flex aspect-square flex-col items-start justify-between rounded-lg border p-1.5 text-left transition-transform duration-120 hover:scale-[1.04] active:scale-[0.98]',
                    loadClasses[level],
                    level === 0 ? 'border-border' : 'border-transparent',
                    !inMonth && 'pointer-events-none opacity-25',
                    isToday(d) && 'ring-primary ring-offset-background ring-2 ring-offset-2',
                  )}
                >
                  <span className="text-caption tabular font-medium">{fmt(d, 'd')}</span>
                  {/* Indicador no cromático: barra de relleno */}
                  <span className="bg-foreground/10 h-0.5 w-full overflow-hidden rounded-full">
                    <span
                      className="bg-foreground/50 block h-full rounded-full"
                      style={{ width: `${Math.min(100, (l?.ratio ?? 0) * 100)}%` }}
                    />
                  </span>
                  {ms.length > 0 && (
                    <Flag
                      className={cn(
                        'absolute top-1.5 right-1.5 size-3',
                        ms.every((m) => m.completed_at) ? 'text-success' : 'text-ai',
                      )}
                    />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="font-medium first-letter:uppercase">{fmt(d, "EEEE d 'de' MMMM")}</p>
                <p className="tabular">
                  {loadLabels[level]} · {formatDuration(l?.plannedMinutes ?? 0)} de {formatDuration(capacity)}
                </p>
                {ms.map((m) => (
                  <p key={m.id}>⚑ {m.title}</p>
                ))}
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>
      <div className="text-caption text-muted-foreground flex flex-wrap items-center gap-3">
        {loadLabels.map((label, i) => (
          <span key={label} className="flex items-center gap-1.5">
            <span
              className={cn(
                'size-3 rounded-sm border',
                loadClasses[i],
                i === 0 ? 'border-border' : 'border-transparent',
              )}
            />
            {label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <Flag className="text-ai size-3" /> Hito
        </span>
      </div>
    </div>
  )
}
