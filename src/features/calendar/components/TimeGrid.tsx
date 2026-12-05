import { useEffect, useRef } from 'react'
import { isToday as isTodayFn } from 'date-fns'
import { cn } from '@/lib/utils'
import { fmt, fromDateString, toDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'
import { HOUR_HEIGHT } from '../model/layout'
import { useCalendarData } from '../hooks/useCalendarData'
import { useBlockActions } from '../hooks/useBlocks'
import { useDailyLoad } from '../hooks/useDailyLoad'
import { loadClasses } from '@/lib/ui/colors'
import { DayColumn } from './DayColumn'

/** Vistas Día y Semana: cabecera de días + gutter de horas + columnas soltables. */
export function TimeGrid({ days, showHeader = true }: { days: string[]; showHeader?: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const { blocks, resolve } = useCalendarData()
  const { resizeBlock, unschedule } = useBlockActions()
  const { load } = useDailyLoad()
  const setSelectedDate = useUi((s) => s.setSelectedDate)
  const setCalendarMode = useUi((s) => s.setCalendarMode)

  // Al montar: mostrar la hora actual con contexto (entre 7:00 y 14:00 como inicio)
  useEffect(() => {
    const h = Math.min(14, Math.max(7, new Date().getHours() - 2))
    scrollRef.current?.scrollTo({ top: h * HOUR_HEIGHT })
  }, [])

  const cols = `56px repeat(${days.length}, minmax(0, 1fr))`

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto">
        {showHeader && (
          <div
            className="border-border bg-background/95 sticky top-0 z-40 grid border-b backdrop-blur"
            style={{ gridTemplateColumns: cols }}
          >
            <div />
            {days.map((d) => {
              const date = fromDateString(d)
              const today = isTodayFn(date)
              const level = load.get(d)?.level ?? 0
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d)
                    setCalendarMode('day')
                  }}
                  className="group border-border hover:bg-surface-overlay/50 flex flex-col items-center gap-1 border-l py-2"
                >
                  <span className="text-micro text-muted-foreground font-medium tracking-wide uppercase">
                    {fmt(date, 'EEE')}
                  </span>
                  <span
                    className={cn(
                      'text-heading tabular flex size-7 items-center justify-center rounded-full',
                      today && 'bg-primary text-primary-foreground',
                    )}
                  >
                    {fmt(date, 'd')}
                  </span>
                  <span
                    className={cn('h-1 w-8 rounded-full', loadClasses[level], level === 0 && 'bg-border')}
                    aria-hidden
                  />
                </button>
              )
            })}
          </div>
        )}

        <div className="grid" style={{ gridTemplateColumns: cols }}>
          <div className="relative" style={{ height: HOUR_HEIGHT * 24 }}>
            {Array.from({ length: 23 }, (_, i) => i + 1).map((h) => (
              <span
                key={h}
                className="text-micro text-subtle-foreground tabular absolute right-2 -translate-y-1/2"
                style={{ top: h * HOUR_HEIGHT }}
              >
                {String(h).padStart(2, '0')}:00
              </span>
            ))}
          </div>
          {days.map((d) => (
            <DayColumn
              key={d}
              day={d}
              blocks={blocks}
              resolve={resolve}
              isToday={d === toDateString(new Date())}
              onResize={resizeBlock}
              onUnschedule={unschedule}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
