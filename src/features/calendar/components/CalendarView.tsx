import { useMemo } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { addDays, eachDayOfInterval, endOfWeek, isSameDay, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Kbd } from '@/components/common/Kbd'
import { useIsMobile } from '@/lib/platform'
import { fmt, fromDateString, toDateString } from '@/lib/time'
import { useUi, type CalendarMode } from '@/lib/ui/store'
import { cn } from '@/lib/utils'
import { loadClasses } from '@/lib/ui/colors'
import { useDailyLoad } from '../hooks/useDailyLoad'
import { MonthGrid } from './MonthGrid'
import { TimeGrid } from './TimeGrid'
import { UnscheduledTray } from './UnscheduledTray'

export function CalendarView() {
  const mobile = useIsMobile()
  const { selectedDate, calendarMode, step, goToday, setCalendarMode } = useUi()
  const date = fromDateString(selectedDate)
  // En móvil no hay vista semana con 7 columnas: se usa Día + tira semanal
  const mode: CalendarMode = mobile && calendarMode === 'week' ? 'day' : calendarMode

  const days = useMemo(() => {
    if (mode === 'day') return [selectedDate]
    return eachDayOfInterval({
      start: startOfWeek(date, { weekStartsOn: 1 }),
      end: endOfWeek(date, { weekStartsOn: 1 }),
    }).map(toDateString)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, selectedDate])

  const title =
    mode === 'month'
      ? fmt(date, 'MMMM yyyy')
      : mode === 'week'
        ? `${fmt(fromDateString(days[0]), 'd MMM')} – ${fmt(fromDateString(days[6]), 'd MMM yyyy')}`
        : mobile
          ? fmt(date, 'MMMM yyyy') // la tira semanal ya muestra el día
          : fmt(date, "EEEE, d 'de' MMMM yyyy")

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className={cn('border-border flex items-center gap-2 border-b px-4', mobile ? 'h-14' : 'h-12')}>
        <h1 className="text-title flex-1 truncate first-letter:uppercase">{title}</h1>
        {!mobile && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="sm" onClick={goToday}>
                Hoy
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              Ir a hoy <Kbd>.</Kbd>
            </TooltipContent>
          </Tooltip>
        )}
        <div className="flex">
          <Button variant="ghost" size="icon-sm" aria-label="Anterior" onClick={() => step(-1)}>
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Siguiente" onClick={() => step(1)}>
            <ChevronRight />
          </Button>
        </div>
        <Tabs value={mode} onValueChange={(v) => setCalendarMode(v as CalendarMode)}>
          <TabsList className="h-8">
            <TabsTrigger value="day" className="text-small px-2.5">
              Día
            </TabsTrigger>
            {!mobile && (
              <TabsTrigger value="week" className="text-small px-2.5">
                Semana
              </TabsTrigger>
            )}
            <TabsTrigger value="month" className="text-small px-2.5">
              Mes
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      {mobile && mode === 'day' && (
        <>
          <WeekStrip />
          <UnscheduledTray day={selectedDate} />
        </>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${mode}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          className="flex min-h-0 flex-1 flex-col"
          // Swipe horizontal para cambiar de periodo en móvil
          onPanEnd={
            mobile
              ? (_, info) => {
                  if (Math.abs(info.offset.x) > 80 && Math.abs(info.offset.x) > Math.abs(info.offset.y) * 1.5)
                    step(info.offset.x < 0 ? 1 : -1)
                }
              : undefined
          }
          style={mobile ? { touchAction: 'pan-y' } : undefined}
        >
          {mode === 'month' ? <MonthGrid /> : <TimeGrid days={days} showHeader={!mobile} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/** Tira de 7 días (móvil) con indicador de carga. */
function WeekStrip() {
  const { selectedDate, setSelectedDate } = useUi()
  const { load } = useDailyLoad()
  const date = fromDateString(selectedDate)
  const start = startOfWeek(date, { weekStartsOn: 1 })
  return (
    <div className="border-border grid grid-cols-7 border-b px-2 py-1.5">
      {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => {
        const key = toDateString(d)
        const active = key === selectedDate
        const level = load.get(key)?.level ?? 0
        return (
          <button
            key={key}
            type="button"
            onClick={() => setSelectedDate(key)}
            className={cn(
              'flex flex-col items-center gap-1 rounded-lg py-1.5 transition-colors duration-120',
              active ? 'bg-surface-overlay' : 'active:bg-surface-overlay/60',
            )}
          >
            <span className="text-micro text-muted-foreground uppercase">{fmt(d, 'EEEEE')}</span>
            <span
              className={cn(
                'text-heading tabular flex size-8 items-center justify-center rounded-full',
                isSameDay(d, new Date()) && 'text-primary',
                active && 'bg-primary text-primary-foreground',
              )}
            >
              {fmt(d, 'd')}
            </span>
            <span className={cn('h-1 w-5 rounded-full', level ? loadClasses[level] : 'bg-transparent')} />
          </button>
        )
      })}
    </div>
  )
}
