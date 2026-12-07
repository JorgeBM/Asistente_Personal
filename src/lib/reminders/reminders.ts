import { addDays } from 'date-fns'
import { toDateString } from '@/lib/time'
import type { Task, TimeBlock } from '@/lib/supabase/types'

export interface ReminderSettings {
  enabled: boolean
  /** Minutos de antelación para eventos y tareas con hora. */
  leadMinutes: number
  summary: boolean
  /** Hora local del resumen diario, 'HH:mm'. */
  summaryTime: string
}

export const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: false,
  leadMinutes: 10,
  summary: true,
  summaryTime: '08:30',
}

export interface Reminder {
  /** Estable entre recálculos: mismo recordatorio → misma clave. */
  key: string
  at: Date
  title: string
  body: string
}

/** Días hacia delante que se programan (Android las guarda en el sistema). */
export const HORIZON_DAYS = 3
const MAX_REMINDERS = 60

const isOpen = (t: Task) =>
  !t.deleted_at && t.status !== 'done' && t.status !== 'cancelled'

const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

/** Clave numérica estable (Android exige ids enteros). */
export function reminderId(key: string): number {
  let h = 5381
  for (let i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) | 0
  return Math.abs(h) % 2_000_000_000 || 1
}

function summaryBody(tasks: Task[], blocks: TimeBlock[], day: string): string {
  const todo = tasks.filter(
    (t) =>
      isOpen(t) &&
      !t.parent_task_id &&
      (t.planned_date === day || (t.due_at && toDateString(new Date(t.due_at)) === day)),
  ).length
  const events = blocks.filter(
    (b) => !b.deleted_at && !b.task_id && toDateString(new Date(b.starts_at)) === day,
  ).length
  const parts = [
    `${todo} ${todo === 1 ? 'tarea' : 'tareas'}`,
    `${events} ${events === 1 ? 'evento' : 'eventos'}`,
  ]
  return todo + events === 0 ? 'Día despejado: elige tus prioridades.' : `Hoy tienes ${parts.join(' y ')}.`
}

/**
 * Recordatorios futuros dentro del horizonte. Lógica pura: se recalcula entera
 * cada vez que cambian los datos y el nativo reemplaza lo programado.
 */
export function buildReminders(
  tasks: Task[],
  blocks: TimeBlock[],
  settings: ReminderSettings,
  now: Date,
): Reminder[] {
  if (!settings.enabled) return []
  const limit = addDays(now, HORIZON_DAYS)
  const lead = settings.leadMinutes * 60_000
  const out: Reminder[] = []
  const push = (r: Reminder) => r.at > now && r.at <= limit && out.push(r)

  for (const b of blocks) {
    if (b.deleted_at || b.all_day || b.task_id) continue // los bloques de tarea los cubre la tarea
    const start = new Date(b.starts_at)
    push({
      key: `block:${b.id}:${b.starts_at}`,
      at: new Date(start.getTime() - lead),
      title: b.title ?? 'Evento',
      body: `Empieza a las ${hhmm(start)}${b.location ? ` · ${b.location}` : ''}`,
    })
  }

  for (const t of tasks) {
    if (!isOpen(t) || !t.due_at) continue
    const due = new Date(t.due_at)
    push({
      key: `task:${t.id}:${t.due_at}`,
      at: new Date(due.getTime() - lead),
      title: t.title,
      body: `Vence a las ${hhmm(due)}`,
    })
  }

  if (settings.summary && /^\d{2}:\d{2}$/.test(settings.summaryTime)) {
    const [h, m] = settings.summaryTime.split(':').map(Number)
    for (let i = 0; i <= HORIZON_DAYS; i++) {
      const day = addDays(now, i)
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m)
      push({
        key: `summary:${toDateString(day)}`,
        at,
        title: 'Tu día en Tempo',
        body: summaryBody(tasks, blocks, toDateString(day)),
      })
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_REMINDERS)
}
