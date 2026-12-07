import { addDays, getDate, getDay } from 'date-fns'
import { fromDateString, toDateString } from '@/lib/time'
import type { Task } from '@/lib/supabase/types'

const CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

/** Plantilla de una serie: lleva la regla y no se muestra como tarea. */
export const isTemplate = (t: Task) => !!t.recurrence_rule

/** Fechas ('yyyy-MM-dd') de [from, to] en las que la regla genera una ocurrencia. */
export function occurrenceDates(rule: string, startedOn: string, from: string, to: string): string[] {
  const parts = Object.fromEntries(rule.split(';').map((p) => p.split('='))) as Record<string, string>
  const start = fromDateString(startedOn)
  const days = parts.BYDAY?.split(',')
  const out: string[] = []
  for (let d = fromDateString(from); toDateString(d) <= to; d = addDays(d, 1)) {
    if (toDateString(d) < startedOn) continue
    const ok =
      parts.FREQ === 'DAILY' ||
      (parts.FREQ === 'WEEKLY' && (days ? days.includes(CODES[getDay(d)]) : getDay(d) === getDay(start))) ||
      (parts.FREQ === 'MONTHLY' && getDate(d) === getDate(start))
    if (ok) out.push(toDateString(d))
  }
  return out
}

/** Ocurrencias que faltan en la ventana (las que ya existen, hechas o no, se respetan). */
export function missingOccurrences(
  templates: Task[],
  tasks: Task[],
  from: string,
  to: string,
): { template: Task; date: string }[] {
  const have = new Set(
    tasks.filter((t) => t.recurrence_template_id).map((t) => `${t.recurrence_template_id}|${t.occurrence_date}`),
  )
  return templates
    .filter((t) => !t.deleted_at && t.status !== 'cancelled')
    .flatMap((template) =>
      occurrenceDates(template.recurrence_rule!, toDateString(new Date(template.created_at)), from, to)
        .filter((date) => !have.has(`${template.id}|${date}`))
        .map((date) => ({ template, date })),
    )
}
