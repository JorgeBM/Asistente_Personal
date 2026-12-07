import {
  eachWeekOfInterval,
  endOfMonth,
  endOfWeek,
  isWithinInterval,
  max as maxDate,
  min as minDate,
  startOfMonth,
} from 'date-fns'
import { Flag } from 'lucide-react'
import { TaskCheckbox } from '@/components/common/TaskCheckbox'
import { useDailyLoad } from '@/features/calendar'
import { categoryClasses, loadClasses, loadLabels } from '@/lib/ui/colors'
import { loadLevel } from '@/lib/load'
import { fmt, fromDateString, toDateString } from '@/lib/time'
import { cn } from '@/lib/utils'
import type { Milestone, MonthlyGoal, Project } from '@/lib/supabase/types'

/** Hitos del mes agrupados por semana, con la carga media de cada semana. */
export function WeeklyMilestones({
  month,
  milestones,
  goals,
  projects,
  onToggle,
}: {
  month: Date
  milestones: Milestone[]
  goals: MonthlyGoal[]
  projects: Map<string, Project>
  onToggle: (m: Milestone) => void
}) {
  const { load, capacity } = useDailyLoad()
  const ms = startOfMonth(month)
  const me = endOfMonth(month)
  const weeks = eachWeekOfInterval({ start: ms, end: me }, { weekStartsOn: 1 }).map((ws, i) => {
    const from = maxDate([ws, ms])
    const to = minDate([endOfWeek(ws, { weekStartsOn: 1 }), me])
    return { i, from, to }
  })
  const goalMap = new Map(goals.map((g) => [g.id, g]))
  const today = toDateString(new Date())

  return (
    <div className="space-y-2">
      {weeks.map(({ i, from, to }) => {
        const items = milestones
          .filter((m) => isWithinInterval(fromDateString(m.due_date), { start: from, end: to }))
          .sort((a, b) => a.due_date.localeCompare(b.due_date))
        // Carga media de la semana (días laborables con datos)
        const days: number[] = []
        for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1))
          days.push(load.get(toDateString(d))?.plannedMinutes ?? 0)
        const avg = days.reduce((a, b) => a + b, 0) / Math.max(1, days.length)
        const level = loadLevel(avg, capacity)
        const current = today >= toDateString(from) && today <= toDateString(to)
        return (
          <div
            key={i}
            className={cn(
              'bg-surface rounded-xl border p-3',
              current ? 'border-primary/50' : 'border-border',
            )}
          >
            <div className="flex items-center gap-2">
              <span className="text-small font-medium">Semana {i + 1}</span>
              <span className="text-caption text-muted-foreground tabular">
                {fmt(from, 'd')}–{fmt(to, 'd MMM')}
              </span>
              {current && (
                <span className="bg-primary/15 text-micro text-primary rounded-sm px-1 font-medium">
                  Actual
                </span>
              )}
              <span
                className="text-caption text-muted-foreground ml-auto flex items-center gap-1.5"
                title={`Carga media: ${Math.round(avg)} min/día`}
              >
                <span className={cn('size-2 rounded-full', level ? loadClasses[level] : 'bg-border')} />
                {loadLabels[level]}
              </span>
            </div>
            {items.length === 0 ? (
              <p className="text-caption text-subtle-foreground pt-1.5">Sin hitos esta semana</p>
            ) : (
              <ul className="space-y-1 pt-2">
                {items.map((m) => {
                  const g = m.goal_id ? goalMap.get(m.goal_id) : undefined
                  const p = g?.project_id ? projects.get(g.project_id) : undefined
                  const overdue = !m.completed_at && m.due_date < today
                  return (
                    <li key={m.id} className="text-small flex items-center gap-2.5">
                      <TaskCheckbox checked={!!m.completed_at} onToggle={() => onToggle(m)} />
                      <span
                        className={cn(
                          'min-w-0 flex-1 truncate',
                          m.completed_at && 'text-subtle-foreground line-through',
                        )}
                      >
                        {m.title}
                        {g && <span className="text-muted-foreground"> · {g.title}</span>}
                      </span>
                      {p && (
                        <span
                          className={cn('size-1.5 shrink-0 rounded-full', categoryClasses[p.color].dot)}
                        />
                      )}
                      <span
                        className={cn(
                          'text-caption tabular flex shrink-0 items-center gap-1',
                          overdue ? 'text-danger' : 'text-muted-foreground',
                        )}
                      >
                        <Flag className="size-3" />
                        {fmt(fromDateString(m.due_date), 'EEE d')}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
    </div>
  )
}
