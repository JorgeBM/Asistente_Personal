import { CalendarCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useDailyLoad } from '@/features/calendar'
import { useTaskActions, useTasks } from '@/features/tasks'
import { formatMinutesLoad } from '../model/format'
import { planWeek } from '../model/week-plan'
import { toDateString } from '@/lib/time'

/** «Planificar mi semana»: reparte las tareas sin día según la carga. Deshacer en el toast. */
export function PlanWeekButton() {
  const { data: tasks = [] } = useTasks()
  const { load, capacity } = useDailyLoad()
  const { moveToDay } = useTaskActions()

  const run = () => {
    const minutes = new Map([...load].map(([d, l]) => [d, l.plannedMinutes]))
    const plan = planWeek(tasks, minutes, capacity, toDateString(new Date()))
    if (plan.assignments.length === 0) {
      toast('No hay tareas sin día que repartir', {
        description: plan.unplaced.length ? 'Tu semana ya está llena.' : undefined,
      })
      return
    }
    const byId = new Map(tasks.map((t) => [t.id, t]))
    for (const a of plan.assignments) moveToDay(byId.get(a.taskId)!, a.day)
    toast(`${plan.assignments.length} ${plan.assignments.length === 1 ? 'tarea planificada' : 'tareas planificadas'}`, {
      description: formatMinutesLoad(plan.unplaced.length),
      action: {
        label: 'Deshacer',
        onClick: () => plan.assignments.forEach((a) => moveToDay(byId.get(a.taskId)!, null)),
      },
    })
  }

  return (
    <Button variant="ghost" size="sm" onClick={run}>
      <CalendarCheck /> Planificar semana
    </Button>
  )
}
