import { useState } from 'react'
import { isToday } from 'date-fns'
import { motion } from 'framer-motion'
import { ListTodo, CalendarDays, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TimeGrid, UnscheduledTray, useCalendarData } from '@/features/calendar'
import { WelcomeCallout, useProfile } from '@/features/settings'
import { isDone, tasksForDay, useTasks } from '@/features/tasks'
import { useSuggestions } from '@/features/ai-inbox'
import { useIsMobile } from '@/lib/platform'
import { fmt, formatDuration, fromDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'
import { cn } from '@/lib/utils'
import { DailyBriefing } from './DailyBriefing'
import { CriticalPriorities } from './CriticalPriorities'
import { TodayView } from './TodayView'

function greeting(h: number) {
  if (h < 6) return 'Buenas noches'
  if (h < 13) return 'Buenos días'
  if (h < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

/** Resumen de una línea: tareas pendientes, reuniones y sugerencias de IA. */
function useDaySummary(day: string) {
  const { data: tasks = [] } = useTasks()
  const { blocks } = useCalendarData()
  const { pending } = useSuggestions()
  const open = tasksForDay(tasks, day).filter((t) => !isDone(t)).length
  const meetings = blocks
    .filter(
      (b) => b.source === 'external' && b.starts_at.slice(0, 10) <= day && b.ends_at.slice(0, 10) >= day,
    )
    .filter((b) => fmt(new Date(b.starts_at), 'yyyy-MM-dd') === day)
  const meetingMin = meetings.reduce(
    (a, b) => a + (new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime()) / 60000,
    0,
  )
  return { open, meetings: meetings.length, meetingMin, suggestions: pending.length }
}

/** Pantalla "Hoy": saludo + 3 prioridades + To-Do + agenda con time-blocking. */
export function TodayDashboard() {
  const mobile = useIsMobile()
  const { selectedDate, theme, setTheme, setView } = useUi()
  const { data: profile } = useProfile()
  const { data: allTasks, isSuccess: tasksLoaded } = useTasks()
  const callout = tasksLoaded && <WelcomeCallout hasTasks={(allTasks?.length ?? 0) > 0} />
  const date = fromDateString(selectedDate)
  const today = isToday(date)
  const s = useDaySummary(selectedDate)
  const [mobileTab, setMobileTab] = useState<'list' | 'agenda'>('list')
  const dark = theme !== 'light'

  const header = (
    <header className={cn('shrink-0 px-4', mobile ? 'pt-4 pb-3' : 'px-6 pt-5 pb-4')}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-small text-muted-foreground first-letter:uppercase">
            {fmt(date, "EEEE, d 'de' MMMM")}
          </p>
          <h1 className={cn(mobile ? 'text-title' : 'text-display')}>
            {today
              ? `${greeting(new Date().getHours())}, ${profile?.display_name ?? ''}`
              : 'Planificando ' + fmt(date, 'EEEE')}
          </h1>
          <p className="text-small text-muted-foreground mt-0.5">
            {s.open} tareas pendientes · {s.meetings} reuniones ({formatDuration(Math.round(s.meetingMin))})
            {s.suggestions > 0 && (
              <>
                {' · '}
                <button type="button" onClick={() => setView('inbox')} className="text-ai hover:underline">
                  {s.suggestions} sugerencias de IA
                </button>
              </>
            )}
          </p>
        </div>
        {mobile && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={dark ? 'Tema claro' : 'Tema pizarra'}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        )}
      </div>
    </header>
  )

  if (mobile) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        {header}
        {/* Selector Lista / Agenda al alcance del pulgar en la cabecera */}
        <div className="px-4 pb-2">
          <div className="bg-surface-overlay/60 relative grid grid-cols-2 rounded-xl p-1" role="tablist">
            {(
              [
                ['list', 'Lista', ListTodo],
                ['agenda', 'Agenda', CalendarDays],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={mobileTab === k}
                onClick={() => setMobileTab(k)}
                className={cn(
                  'text-small relative z-10 flex h-9 items-center justify-center gap-1.5',
                  mobileTab === k ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {mobileTab === k && (
                  <motion.span
                    layoutId="today-tab"
                    className="bg-surface-raised shadow-card absolute inset-0 -z-10 rounded-lg"
                    transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                  />
                )}
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1">
          {mobileTab === 'list' ? (
            <TodayView
              variant="embedded"
              intro={
                <div className="space-y-4 px-2 pb-4">
                  {callout}
                  {today && <DailyBriefing />}
                  <CriticalPriorities day={selectedDate} mobile />
                </div>
              }
            />
          ) : (
            <div className="flex h-full min-h-0 flex-col">
              <UnscheduledTray day={selectedDate} />
              <TimeGrid days={[selectedDate]} showHeader={false} />
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}
      <div className="space-y-4 px-6 pb-4">
        {callout}
        {today && <DailyBriefing />}
        <CriticalPriorities day={selectedDate} mobile={false} />
      </div>
      <div className="border-border grid min-h-0 flex-1 grid-cols-[minmax(300px,400px)_minmax(0,1fr)] border-t">
        <div className="border-border min-h-0 border-r">
          <TodayView variant="embedded" />
        </div>
        <div className="flex min-h-0 flex-col">
          <div className="text-caption text-muted-foreground flex h-10 shrink-0 items-center justify-between px-4">
            <span className="text-heading text-foreground">Agenda</span>
            <span>Arrastra tareas a una franja · ajuste de 15 min</span>
          </div>
          <TimeGrid days={[selectedDate]} showHeader={false} />
        </div>
      </div>
    </div>
  )
}
