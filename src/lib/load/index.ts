import { differenceInMinutes } from 'date-fns'
import { toDateString } from '@/lib/time'
import type { CalendarSource, Task, TimeBlock } from '@/lib/supabase/types'

export type LoadLevel = 0 | 1 | 2 | 3 | 4

export interface DayLoad {
  day: string
  plannedMinutes: number
  ratio: number
  level: LoadLevel
}

/** Mismos umbrales que la vista SQL public.daily_load (CLAUDE.md §5.2). */
export function loadLevel(minutes: number, capacity: number): LoadLevel {
  if (minutes <= 0) return 0
  if (minutes <= capacity * 0.4) return 1
  if (minutes <= capacity * 0.75) return 2
  if (minutes <= capacity) return 3
  return 4
}

/**
 * Carga por día = minutos de bloques (sin todo el día, de calendarios que cuentan)
 * + estimación de tareas pendientes planificadas que aún no tienen bloque.
 * Espejo en cliente de la vista SQL, para la UI optimista.
 */
export function computeDailyLoad(
  tasks: Task[],
  blocks: TimeBlock[],
  sources: CalendarSource[],
  capacity: number,
): Map<string, DayLoad> {
  const minutes = new Map<string, number>()
  const add = (day: string, m: number) => minutes.set(day, (minutes.get(day) ?? 0) + m)
  const sourceMap = new Map(sources.map((s) => [s.id, s]))
  const taskMap = new Map(tasks.map((t) => [t.id, t]))
  const blockedTasks = new Set<string>()

  for (const b of blocks) {
    if (b.deleted_at || b.all_day) continue
    if (b.calendar_source_id) {
      const s = sourceMap.get(b.calendar_source_id)
      if (s && (!s.is_enabled || !s.counts_toward_load)) continue
    }
    if (b.task_id) {
      const t = taskMap.get(b.task_id)
      if (!t || t.deleted_at) continue
      blockedTasks.add(b.task_id)
    }
    const start = new Date(b.starts_at)
    add(toDateString(start), differenceInMinutes(new Date(b.ends_at), start))
  }

  for (const t of tasks) {
    if (t.deleted_at || !t.planned_date || blockedTasks.has(t.id)) continue
    if (t.status !== 'todo' && t.status !== 'in_progress') continue
    add(t.planned_date, t.estimate_minutes ?? 30)
  }

  const out = new Map<string, DayLoad>()
  for (const [day, m] of minutes) {
    out.set(day, { day, plannedMinutes: m, ratio: m / capacity, level: loadLevel(m, capacity) })
  }
  return out
}
