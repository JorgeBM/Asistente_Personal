import { bySortKey } from '@/lib/ordering'
import { NOT_SYNCED, type Task } from '@/lib/supabase/types'

export const isActive = (t: Task) => !t.deleted_at
export const isDone = (t: Task) => t.status === 'done'
export const isRecurring = (t: Task) => !!t.recurrence_rule || !!t.recurrence_template_id

/** Tareas raíz planificadas para un día, ordenadas manualmente (pendientes primero). */
export function tasksForDay(tasks: Task[], day: string): Task[] {
  const list = tasks.filter((t) => isActive(t) && !t.parent_task_id && t.planned_date === day).sort(bySortKey)
  return [...list.filter((t) => !isDone(t)), ...list.filter(isDone)]
}

/** Backlog: sin día asignado, o días pasados sin completar (arrastradas). */
export function backlogTasks(tasks: Task[], today: string): Task[] {
  return tasks
    .filter(
      (t) =>
        isActive(t) && !t.parent_task_id && !isDone(t) && (t.planned_date === null || t.planned_date < today),
    )
    .sort(bySortKey)
}

export function subtasksOf(tasks: Task[], parentId: string): Task[] {
  return tasks.filter((t) => isActive(t) && t.parent_task_id === parentId).sort(bySortKey)
}

/** Completar / reabrir manteniendo la restricción tasks_completed_consistency. */
export function togglePatch(t: Task): Partial<Task> {
  return isDone(t)
    ? { status: 'todo', completed_at: null }
    : { status: 'done', completed_at: new Date().toISOString() }
}

/** Texto legible de una RRULE sencilla (FREQ + BYDAY). */
export function describeRecurrence(rule: string | null): string | null {
  if (!rule) return null
  const parts = Object.fromEntries(rule.split(';').map((p) => p.split('=')))
  const days: Record<string, string> = { MO: 'L', TU: 'M', WE: 'X', TH: 'J', FR: 'V', SA: 'S', SU: 'D' }
  if (parts.FREQ === 'DAILY') return 'Cada día'
  if (parts.FREQ === 'WEEKLY')
    return parts.BYDAY
      ? `Semanal · ${parts.BYDAY.split(',')
          .map((d: string) => days[d])
          .join(' ')}`
      : 'Cada semana'
  if (parts.FREQ === 'MONTHLY') return 'Cada mes'
  return 'Recurrente'
}

export function newTask(partial: Partial<Task> & Pick<Task, 'title' | 'sort_key'>): Task {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    notes: null,
    status: 'todo',
    priority: 0,
    project_id: null,
    goal_id: null,
    milestone_id: null,
    parent_task_id: null,
    recurrence_rule: null,
    recurrence_template_id: null,
    occurrence_date: null,
    planned_date: null,
    due_at: null,
    estimate_minutes: 30,
    source: 'manual',
    email_message_id: null,
    completed_at: null,
    created_at: now,
    updated_at: NOT_SYNCED,
    deleted_at: null,
    ...partial,
  }
}

/**
 * Las 3 prioridades críticas del día: pendientes del día ordenadas por
 * prioridad (desc), fecha límite más próxima y, por último, orden manual.
 */
export function criticalPriorities(tasks: Task[], day: string, n = 3): Task[] {
  return tasksForDay(tasks, day)
    .filter((t) => !isDone(t))
    .sort(
      (a, b) =>
        b.priority - a.priority ||
        (a.due_at ?? '9999').localeCompare(b.due_at ?? '9999') ||
        a.sort_key.localeCompare(b.sort_key),
    )
    .slice(0, n)
}
