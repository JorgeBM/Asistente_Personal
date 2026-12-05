import { addDays, nextDay, type Day } from 'date-fns'
import { toDateString } from '@/lib/time'

export interface ParsedTask {
  title: string
  plannedDate: string | null
  estimateMinutes: number | null
  /** Texto legible del día detectado, para la vista previa */
  dayLabel: string | null
}

const WEEKDAYS: Record<string, Day> = {
  domingo: 0,
  lunes: 1,
  martes: 2,
  miercoles: 3,
  miércoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
  sábado: 6,
}

/**
 * Interpreta texto libre en español para crear tareas desde Ctrl+K.
 *   "Llamar a Ana mañana ~15"   → mañana, 15 min
 *   "Revisar contrato el lunes" → próximo lunes
 *   "Preparar demo hoy"         → hoy
 *   "Idea para la landing"      → sin fecha (backlog)
 */
export function parseTaskInput(input: string, now = new Date()): ParsedTask {
  let text = ` ${input.trim()} `
  let plannedDate: string | null = null
  let dayLabel: string | null = null
  let estimateMinutes: number | null = null

  const est = text.match(/\s~(\d{1,3})\s/)
  if (est) {
    estimateMinutes = Number(est[1])
    text = text.replace(est[0], ' ')
  }

  const rules: [RegExp, () => Date, string][] = [
    [/\s(pasado mañana)\s/i, () => addDays(now, 2), 'Pasado mañana'],
    [/\s(mañana)\s/i, () => addDays(now, 1), 'Mañana'],
    [/\s(hoy)\s/i, () => now, 'Hoy'],
  ]
  for (const [re, fn, label] of rules) {
    if (re.test(text)) {
      plannedDate = toDateString(fn())
      dayLabel = label
      text = text.replace(re, ' ')
      break
    }
  }

  if (!plannedDate) {
    const wd = text.match(
      /\s(?:el\s)?(lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo)\s/i,
    )
    if (wd) {
      const name = wd[1].toLowerCase()
      plannedDate = toDateString(nextDay(now, WEEKDAYS[name]))
      dayLabel = name.charAt(0).toUpperCase() + name.slice(1)
      text = text.replace(wd[0], ' ')
    }
  }

  return { title: text.replace(/\s+/g, ' ').trim(), plannedDate, estimateMinutes, dayLabel }
}
