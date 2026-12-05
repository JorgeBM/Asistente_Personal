import { AnimatePresence, motion } from 'framer-motion'
import { CalendarClock, Clock, Flame } from 'lucide-react'
import { TaskCheckbox } from '@/components/common/TaskCheckbox'
import { criticalPriorities, priorityMeta, useTaskActions, useTasks } from '@/features/tasks'
import { useCalendarData } from '@/features/calendar'
import { useProjectMap } from '@/features/settings'
import { categoryClasses } from '@/lib/ui/colors'
import { formatDuration, formatTime } from '@/lib/time'
import { cn } from '@/lib/utils'

/** Las 3 prioridades críticas del día (CLAUDE.md: foco antes que volumen). */
export function CriticalPriorities({ day, mobile }: { day: string; mobile: boolean }) {
  const { data: tasks = [] } = useTasks()
  const { toggle } = useTaskActions()
  const projects = useProjectMap()
  const { scheduledByTask } = useCalendarData()
  const top = criticalPriorities(tasks, day)

  return (
    <section aria-label="Prioridades críticas" className="space-y-2">
      <h2 className="text-micro text-muted-foreground flex items-center gap-1.5 font-medium tracking-wide uppercase">
        <Flame className="text-warning size-3.5" /> 3 prioridades críticas
      </h2>
      <div className={cn('grid gap-2', mobile ? 'grid-cols-1' : 'grid-cols-3')}>
        <AnimatePresence mode="popLayout" initial={false}>
          {top.map((t, i) => {
            const p = t.project_id ? projects.get(t.project_id) : undefined
            const at = scheduledByTask.get(t.id)
            const pm = priorityMeta(t.priority)
            return (
              <motion.article
                key={t.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                className="border-border bg-surface-raised shadow-card relative flex gap-3 overflow-hidden rounded-xl border p-3"
              >
                {p && (
                  <span className={cn('absolute inset-y-0 left-0 w-[3px]', categoryClasses[p.color].dot)} />
                )}
                <span className="text-caption text-subtle-foreground tabular pt-0.5 font-mono">{i + 1}</span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p
                    className={cn(
                      'line-clamp-2',
                      mobile ? 'text-body-mobile font-medium' : 'text-body font-medium',
                    )}
                  >
                    {t.title}
                  </p>
                  <div className="text-caption text-muted-foreground tabular flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                    {t.priority > 0 && <span className={pm.tone}>{pm.label}</span>}
                    {p && <span>{p.name}</span>}
                    {at ? (
                      <span className="text-primary flex items-center gap-1">
                        <CalendarClock className="size-3" />
                        {formatTime(at)}
                      </span>
                    ) : (
                      t.estimate_minutes && (
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" />
                          {formatDuration(t.estimate_minutes)}
                        </span>
                      )
                    )}
                  </div>
                </div>
                <TaskCheckbox checked={false} priority={t.priority} onToggle={() => toggle(t)} size="lg" />
              </motion.article>
            )
          })}
        </AnimatePresence>
        {top.length < 3 &&
          Array.from({ length: 3 - top.length }, (_, i) => (
            <div
              key={`empty-${i}`}
              className={cn(
                'border-border text-small text-subtle-foreground flex items-center justify-center rounded-xl border border-dashed p-3',
                mobile && i > 0 && 'hidden',
              )}
            >
              {top.length === 0 && i === 0
                ? '¡Nada urgente! Disfruta del día'
                : 'Hueco libre para otra prioridad'}
            </div>
          ))}
      </div>
    </section>
  )
}
