import { NOT_SYNCED } from '@/lib/supabase/types'
import { useState } from 'react'
import { endOfMonth, startOfMonth } from 'date-fns'
import { ChevronLeft, ChevronRight, Plus, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/common/EmptyState'
import { useDailyLoad } from '@/features/calendar'
import { useProjectMap } from '@/features/settings'
import { isDone, useTasks } from '@/features/tasks'
import { useIsMobile } from '@/lib/platform'
import { keyAtEnd } from '@/lib/ordering'
import { fmt, formatDuration, fromDateString, toDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'
import { cn } from '@/lib/utils'
import { goalProgress } from '../model/goals'
import { useCreateGoal, useGoals, useMilestones, useToggleMilestone } from '../hooks/usePlanning'
import { GoalCard } from './GoalCard'
import { PlanWeekButton } from './PlanWeekButton'
import { LoadHeatmap } from './LoadHeatmap'
import { WeeklyMilestones } from './WeeklyMilestones'

/** Planificación mensual: objetivos, hitos y carga visual por día. */
export function PlanView() {
  const mobile = useIsMobile()
  const { selectedDate, step } = useUi()
  const month = startOfMonth(fromDateString(selectedDate))
  const monthKey = toDateString(month)
  const { data: goals = [], isLoading } = useGoals()
  const { data: milestones = [] } = useMilestones()
  const { data: tasks = [] } = useTasks()
  const projects = useProjectMap()
  const { load, capacity } = useDailyLoad()
  const toggleMilestone = useToggleMilestone()

  const monthGoals = goals
    .filter((g) => g.month === monthKey)
    .sort((a, b) => a.sort_key.localeCompare(b.sort_key))
  const from = monthKey
  const to = toDateString(endOfMonth(month))
  const monthMilestones = milestones.filter((m) => m.due_date >= from && m.due_date <= to)
  const monthLoads = [...load.values()].filter((l) => l.day >= from && l.day <= to)
  const plannedMinutes = monthLoads.reduce((a, l) => a + l.plannedMinutes, 0)
  const overloaded = monthLoads.filter((l) => l.level === 4).length
  const pendingMilestones = monthMilestones.filter((m) => !m.completed_at).length

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header
        className={cn(
          'border-border flex shrink-0 items-center gap-2 border-b px-4',
          mobile ? 'h-14' : 'h-12',
        )}
      >
        <h1 className="text-title flex-1 first-letter:uppercase">{fmt(month, 'MMMM yyyy')}</h1>
        <PlanWeekButton />
        <Button variant="ghost" size="icon-sm" aria-label="Mes anterior" onClick={() => step(-1)}>
          <ChevronLeft />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Mes siguiente" onClick={() => step(1)}>
          <ChevronRight />
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto pb-24">
        <div
          className={cn(
            'mx-auto grid max-w-6xl gap-6 p-4',
            !mobile && 'grid-cols-[minmax(0,1fr)_minmax(0,420px)] p-6',
          )}
        >
          {/* Columna objetivos */}
          <section className={cn('space-y-3', mobile && 'order-2')}>
            <div className="flex items-center justify-between">
              <h2 className="text-heading">Objetivos del mes</h2>
              <span className="text-caption text-muted-foreground tabular">{monthGoals.length}</span>
            </div>
            {isLoading ? (
              Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)
            ) : monthGoals.length === 0 ? (
              <EmptyState
                icon={Target}
                title="Sin objetivos este mes"
                description="Define 2–4 objetivos para enfocar el mes."
              />
            ) : (
              monthGoals.map((g) => {
                const linked = tasks.filter((t) => t.goal_id === g.id && !t.deleted_at)
                return (
                  <GoalCard
                    key={g.id}
                    goal={g}
                    project={g.project_id ? projects.get(g.project_id) : undefined}
                    progress={goalProgress(g, milestones)}
                    milestones={milestones.filter((m) => m.goal_id === g.id)}
                    linkedTasks={{ done: linked.filter(isDone).length, total: linked.length }}
                    onToggleMilestone={(m) => toggleMilestone.mutate(m)}
                  />
                )
              })
            )}
            <NewGoal month={monthKey} sortKeys={monthGoals.map((g) => g.sort_key)} />
          </section>

          {/* Columna carga */}
          <section className={cn('space-y-4', mobile && 'order-1')}>
            <h2 className="text-heading">Carga por día</h2>
            <div className="border-border bg-surface rounded-xl border p-4">
              <LoadHeatmap month={month} milestones={monthMilestones} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Planificado" value={formatDuration(plannedMinutes)} />
              <Stat
                label="Días en sobrecarga"
                value={String(overloaded)}
                tone={overloaded ? 'text-danger' : undefined}
              />
              <Stat label="Hitos pendientes" value={String(pendingMilestones)} />
            </div>
            <p className="text-caption text-muted-foreground">
              Capacidad diaria: {formatDuration(capacity)}. Se cuentan bloques del calendario, eventos
              importados y la estimación de tareas planificadas sin hora.
            </p>
            <h2 className="text-heading pt-2">Hitos por semana</h2>
            <WeeklyMilestones
              month={month}
              milestones={monthMilestones}
              goals={goals}
              projects={projects}
              onToggle={(m) => toggleMilestone.mutate(m)}
            />
          </section>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="border-border bg-surface rounded-lg border p-3">
      <p className={cn('text-heading tabular md:text-title whitespace-nowrap', tone)}>{value}</p>
      <p className="text-caption text-muted-foreground">{label}</p>
    </div>
  )
}

function NewGoal({ month, sortKeys }: { month: string; sortKeys: string[] }) {
  const [title, setTitle] = useState('')
  const create = useCreateGoal()
  const submit = () => {
    if (!title.trim()) return
    const now = new Date().toISOString()
    create.mutate({
      id: crypto.randomUUID(),
      month,
      title: title.trim(),
      description: null,
      project_id: null,
      status: 'active',
      progress: 0,
      sort_key: keyAtEnd([...sortKeys].sort()),
      created_at: now,
      updated_at: NOT_SYNCED,
      deleted_at: null,
    })
    setTitle('')
  }
  return (
    <label className="border-border text-muted-foreground focus-within:border-border-strong flex h-11 items-center gap-2.5 rounded-xl border border-dashed px-3">
      <Plus className="size-4" />
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        placeholder="Nuevo objetivo del mes…"
        className="text-foreground placeholder:text-subtle-foreground flex-1 bg-transparent outline-none"
      />
    </label>
  )
}
