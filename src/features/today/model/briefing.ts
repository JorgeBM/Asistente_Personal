import type { DayLoad, LoadLevel } from '@/lib/load'
import { toDateString } from '@/lib/time'
import type { Task } from '@/lib/supabase/types'

export interface Briefing {
  /** Tareas abiertas de días anteriores o con plazo ya vencido. */
  overdue: Task[]
  /** Tareas abiertas cuyo plazo vence hoy, por hora. */
  dueToday: Task[]
  openToday: number
  plannedMinutes: number
  level: LoadLevel
  suggestions: number
  headline: string
}

const open = (t: Task) =>
  !t.deleted_at && !t.parent_task_id && t.status !== 'done' && t.status !== 'cancelled'

/** Resumen del día: lógica pura sobre la caché (sin red). `today` en 'yyyy-MM-dd' local. */
export function buildBriefing(
  tasks: Task[],
  today: string,
  /** Carga del día ya calculada (tareas + bloques), la misma que muestra el To-Do. */
  load: Pick<DayLoad, 'plannedMinutes' | 'level'> | undefined,
  suggestions: number,
): Briefing {
  const active = tasks.filter(open)
  const dueDay = (t: Task) => (t.due_at ? toDateString(new Date(t.due_at)) : null)
  const overdue = active.filter((t) => {
    const due = dueDay(t)
    return (due !== null && due < today) || (t.planned_date !== null && t.planned_date < today)
  })
  const dueToday = active
    .filter((t) => dueDay(t) === today)
    .sort((a, b) => (a.due_at ?? '').localeCompare(b.due_at ?? ''))
  const todays = active.filter((t) => t.planned_date === today)
  const plannedMinutes = load?.plannedMinutes ?? 0
  const level = load?.level ?? 0

  const headline =
    level === 4
      ? 'Día sobrecargado: mueve algo a otro día.'
      : overdue.length > 0
        ? `Tienes ${overdue.length} ${overdue.length === 1 ? 'tarea atrasada' : 'tareas atrasadas'}: decide qué haces con ${overdue.length === 1 ? 'ella' : 'ellas'}.`
        : dueToday.length > 0
          ? `${dueToday.length === 1 ? 'Vence 1 tarea' : `Vencen ${dueToday.length} tareas`} hoy.`
          : todays.length === 0
            ? 'Día despejado: elige tus prioridades.'
            : 'Todo en orden para hoy.'

  return { overdue, dueToday, openToday: todays.length, plannedMinutes, level, suggestions, headline }
}
