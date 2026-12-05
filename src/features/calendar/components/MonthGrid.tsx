import { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { categoryClasses, loadClasses, loadLabels } from '@/lib/ui/colors'
import { fmt, formatDuration, fromDateString, toDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'
import { cn } from '@/lib/utils'
import type { DropData } from '@/lib/dnd'
import { useCalendarData } from '../hooks/useCalendarData'
import { useDailyLoad } from '../hooks/useDailyLoad'
import type { DayLoad } from '@/lib/load'

/** Vista Mes: cada celda muestra carga del día y los primeros elementos. */
export function MonthGrid() {
  const selectedDate = useUi((s) => s.selectedDate)
  const monthKey = selectedDate.slice(0, 7) // 'yyyy-MM': solo se recalcula al cambiar de mes
  const selected = fromDateString(selectedDate)
  const { blocks, resolve } = useCalendarData()
  const { load } = useDailyLoad()

  const days = useMemo(() => {
    const first = fromDateString(`${monthKey}-01`)
    return eachDayOfInterval({
      start: startOfWeek(startOfMonth(first), { weekStartsOn: 1 }),
      end: endOfWeek(endOfMonth(first), { weekStartsOn: 1 }),
    })
  }, [monthKey])
  const byDay = useMemo(() => {
    const m = new Map<string, typeof blocks>()
    for (const b of blocks) {
      const d = toDateString(new Date(b.starts_at))
      m.set(d, [...(m.get(d) ?? []), b])
    }
    for (const l of m.values()) l.sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    return m
  }, [blocks])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-border grid grid-cols-7 border-b">
        {days.slice(0, 7).map((d) => (
          <div
            key={d.toISOString()}
            className="text-micro text-muted-foreground py-2 text-center font-medium tracking-wide uppercase"
          >
            {fmt(d, 'EEE')}
          </div>
        ))}
      </div>
      <div
        className="grid min-h-0 flex-1 grid-cols-7"
        style={{ gridTemplateRows: `repeat(${days.length / 7}, minmax(0, 1fr))` }}
      >
        {days.map((d) => {
          const key = toDateString(d)
          return (
            <MonthCell
              key={key}
              day={key}
              date={d}
              inMonth={isSameMonth(d, selected)}
              load={load.get(key)}
              items={(byDay.get(key) ?? []).map((b) => ({ id: b.id, ...resolve(b) }))}
            />
          )
        })}
      </div>
    </div>
  )
}

function MonthCell({
  day,
  date,
  inMonth,
  load,
  items,
}: {
  day: string
  date: Date
  inMonth: boolean
  load?: DayLoad
  items: { id: string; title: string; color: keyof typeof categoryClasses; done: boolean }[]
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `month:${day}`,
    data: { type: 'month-day', day } satisfies DropData,
  })
  const setSelectedDate = useUi((s) => s.setSelectedDate)
  const setCalendarMode = useUi((s) => s.setCalendarMode)
  const level = load?.level ?? 0
  const visible = items.slice(0, 3)

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => {
        setSelectedDate(day)
        setCalendarMode('day')
      }}
      className={cn(
        'border-border hover:bg-surface-overlay/50 flex min-h-0 flex-col gap-1 overflow-hidden border-r border-b p-1.5 text-left transition-colors duration-120',
        !inMonth && 'opacity-40',
        isOver && 'bg-primary/8 ring-primary ring-1 ring-inset',
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={cn(
            'text-small tabular flex size-6 items-center justify-center rounded-full',
            isToday(date) && 'bg-primary text-primary-foreground font-semibold',
          )}
        >
          {fmt(date, 'd')}
        </span>
        {load && (
          <span
            className={cn('text-micro tabular rounded-sm px-1', loadClasses[level])}
            title={`${loadLabels[level]} · ${formatDuration(load.plannedMinutes)}`}
          >
            {Math.round(load.ratio * 100)}%
          </span>
        )}
      </div>
      {visible.map((it) => (
        <span
          key={it.id}
          className={cn(
            'text-micro flex items-center gap-1 truncate rounded-sm px-1',
            categoryClasses[it.color].bg,
            it.done && 'line-through opacity-60',
          )}
        >
          <span className={cn('size-1.5 shrink-0 rounded-full', categoryClasses[it.color].dot)} />
          <span className="truncate">{it.title}</span>
        </span>
      ))}
      {items.length > 3 && (
        <span className="text-micro text-muted-foreground px-1">+{items.length - 3} más</span>
      )}
    </button>
  )
}
