import { addDays, getDay } from 'date-fns'
import { fromDateString, toDateString } from '@/lib/time'
import type { Task } from '@/lib/supabase/types'

export interface WeekAssignment {
  taskId: string
  day: string
}

export interface WeekPlan {
  assignments: WeekAssignment[]
  /** Tareas que no caben sin pasar la capacidad de ningún día. */
  unplaced: string[]
  days: string[]
}

const DEFAULT_ESTIMATE = 30

/** Próximos `count` días laborables (lun–vie) a partir de `from` incluido. */
export function workDays(from: string, count = 5): string[] {
  const out: string[] = []
  let d = fromDateString(from)
  while (out.length < count) {
    const wd = getDay(d)
    if (wd !== 0 && wd !== 6) out.push(toDateString(d))
    d = addDays(d, 1)
  }
  return out
}

/**
 * Reparte las tareas sin día por los próximos días laborables.
 * Orden: plazo más cercano, prioridad, luego orden manual. Cada tarea va al día
 * menos cargado que respete su plazo y deje margen; si no cabe en ninguno,
 * queda sin colocar (salvo que tenga plazo: entonces se coloca en el menos cargado).
 * `load` = minutos ya planificados por día (carga actual).
 */
export function planWeek(
  tasks: Task[],
  load: Map<string, number>,
  capacity: number,
  today: string,
  windowDays = 7,
): WeekPlan {
  const days = workDays(today, 5).filter((d) => d < toDateString(addDays(fromDateString(today), windowDays)))
  const minutes = new Map(days.map((d) => [d, load.get(d) ?? 0]))
  const dueDay = (t: Task) => (t.due_at ? toDateString(new Date(t.due_at)) : null)

  const candidates = tasks
    .filter(
      (t) =>
        !t.deleted_at &&
        !t.parent_task_id &&
        !t.planned_date &&
        (t.status === 'todo' || t.status === 'in_progress'),
    )
    .sort(
      (a, b) =>
        (dueDay(a) ?? '9999').localeCompare(dueDay(b) ?? '9999') ||
        b.priority - a.priority ||
        a.sort_key.localeCompare(b.sort_key),
    )

  const assignments: WeekAssignment[] = []
  const unplaced: string[] = []
  for (const t of candidates) {
    const est = t.estimate_minutes ?? DEFAULT_ESTIMATE
    const due = dueDay(t)
    // Con plazo: solo hasta ese día (si ya venció, el primer día disponible)
    let allowed = due ? days.filter((d) => d <= due) : days
    if (allowed.length === 0) allowed = days.slice(0, 1)
    const best = [...allowed].sort((a, b) => minutes.get(a)! - minutes.get(b)! || a.localeCompare(b))[0]
    if (!best) {
      unplaced.push(t.id)
      continue
    }
    if (minutes.get(best)! + est > capacity && !due) {
      unplaced.push(t.id)
      continue
    }
    minutes.set(best, minutes.get(best)! + est)
    assignments.push({ taskId: t.id, day: best })
  }
  return { assignments, unplaced, days }
}
