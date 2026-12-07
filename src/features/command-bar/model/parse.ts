import { addDays, nextDay, type Day } from 'date-fns'
import { toDateString } from '@/lib/time'

export interface ParsedTask {
  title: string
  plannedDate: string | null
  estimateMinutes: number | null
  /** Texto legible del día detectado, para la vista previa */
  dayLabel: string | null
  /** Hora detectada ('HH:mm'), p. ej. "a las diez y media" → '10:30' */
  time: string | null
  /** Regla de repetición (RRULE sencilla), p. ej. 'FREQ=WEEKLY;BYDAY=MO,WE' */
  recurrence: string | null
}

const WEEKDAYS: Record<string, Day> = {
  domingo: 0,
  lunes: 1,
  martes: 2,
  miercoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
}
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

const UNITS: Record<string, number> = {
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiun: 21,
  veintiuno: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
}
const WORDS = Object.keys(UNITS).sort((a, b) => b.length - a.length)
const SMALL = 'uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve'
/** Número en cifras o en palabras ("quince", "treinta y cinco"). */
const NUM = `\\d{1,3}|(?:treinta|cuarenta|cincuenta)(?:\\s+y\\s+(?:${SMALL}))?|${WORDS.join('|')}`

const ACCENTS: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u', ñ: 'n' }
/** Minúsculas sin tildes conservando la longitud (los índices valen para el texto original). */
const fold = (s: string) => s.toLowerCase().replace(/[áéíóúüñ]/g, (c) => ACCENTS[c] ?? c)

function numberOf(s: string): number {
  if (/^\d+$/.test(s)) return Number(s)
  const [tens, , unit] = s.split(/\s+/)
  return (UNITS[tens] ?? 0) + (unit ? (UNITS[unit] ?? 0) : 0)
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Texto con dos vistas sincronizadas: el original (para el título) y el normalizado (para buscar). */
class Source {
  constructor(
    public raw: string,
    public f: string,
  ) {}
  /** Busca con `re` sobre la vista normalizada y, si hay coincidencia, la elimina de ambas. */
  take(re: RegExp): RegExpExecArray | null {
    const m = re.exec(this.f)
    if (!m) return null
    const cut = (s: string) => `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`
    this.raw = cut(this.raw)
    this.f = cut(this.f)
    return m
  }
}

// ---------------------------------------------------------------- hora
type DayPart = 'manana' | 'tarde' | 'noche' | 'madrugada' | 'am' | 'pm' | undefined

function resolveHour(h: number, part: DayPart): number {
  if ((part === 'tarde' || part === 'noche' || part === 'pm') && h < 12) return h + 12
  if (!part && h >= 1 && h <= 7) return h + 12 // "a las cinco" casi siempre es por la tarde
  return h
}

function takeTime(src: Source): string | null {
  const part = '(?:\\s+de\\s+la\\s+(manana|tarde|noche|madrugada)|\\s*(am|pm))?'
  // "a las 10", "a las 10:30", "a las 17h", "a las 5 de la tarde"
  let m = src.take(
    new RegExp(`\\ba\\s+las?\\s+(\\d{1,2})(?:\\s*[:.h]\\s*(\\d{2}))?(?:\\s*h(?:oras)?\\b)?${part}(?!\\d)`),
  )
  if (m) {
    const h = Number(m[1])
    const min = Number(m[2] ?? 0)
    if (h > 23 || min > 59) return null
    return `${pad(resolveHour(h, (m[3] ?? m[4]) as DayPart))}:${pad(min)}`
  }
  // "a las diez y media", "a la una menos cuarto", "a las cinco de la tarde"
  m = src.take(
    new RegExp(
      `\\ba\\s+las?\\s+(${NUM})(?:\\s+(y\\s+media|y\\s+cuarto|menos\\s+cuarto|en\\s+punto|y\\s+(?:${NUM})|menos\\s+(?:${NUM})))?${part}\\b`,
    ),
  )
  if (m) {
    const h = numberOf(m[1])
    if (h < 1 || h > 12) return null
    const base = resolveHour(h, (m[3] ?? m[4]) as DayPart) * 60
    const adj = m[2] ?? ''
    let total = base
    if (/media/.test(adj)) total += 30
    else if (/y\s+cuarto/.test(adj)) total += 15
    else if (/menos\s+cuarto/.test(adj)) total -= 15
    else if (/^y\s/.test(adj)) total += numberOf(adj.replace(/^y\s+/, ''))
    else if (/^menos\s/.test(adj)) total -= numberOf(adj.replace(/^menos\s+/, ''))
    if (total < 0 || total >= 24 * 60) return null
    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
  }
  if (src.take(/\ba\s+mediodia\b/)) return '12:00'
  return null
}

// ---------------------------------------------------------------- duración
const LEAD = '(?:(?:durante|unos|unas|aproximadamente|como|tardare)\\s+)?'

function takeDuration(src: Source): number | null {
  let m = src.take(/\s~(\d{1,3})(?=\s|$)/)
  if (m) return Number(m[1])
  m = src.take(new RegExp(`\\b${LEAD}(${NUM})\\s+horas?\\s+y\\s+media\\b`))
  if (m) return numberOf(m[1]) * 60 + 30
  m = src.take(new RegExp(`\\b${LEAD}(${NUM})\\s+horas?\\s+y\\s+cuarto\\b`))
  if (m) return numberOf(m[1]) * 60 + 15
  if (src.take(new RegExp(`\\b${LEAD}hora\\s+y\\s+media\\b`))) return 90
  if (src.take(new RegExp(`\\b${LEAD}media\\s+hora\\b`))) return 30
  if (src.take(new RegExp(`\\b${LEAD}tres\\s+cuartos\\s+de\\s+hora\\b`))) return 45
  if (src.take(new RegExp(`\\b${LEAD}(?:un\\s+)?cuarto\\s+de\\s+hora\\b`))) return 15
  m = src.take(new RegExp(`\\b${LEAD}(${NUM})\\s+horas?\\b`))
  if (m) return numberOf(m[1]) * 60
  m = src.take(new RegExp(`\\b${LEAD}(${NUM})\\s*(?:minutos?|mins?)\\b`))
  if (m) return numberOf(m[1])
  return null
}

// ---------------------------------------------------------------- día
function takeDay(src: Source, now: Date): { date: string; label: string } | null {
  const day = (d: Date, label: string) => ({ date: toDateString(d), label })
  if (src.take(/\bpasado\s+manana\b/)) return day(addDays(now, 2), 'Pasado mañana')
  if (src.take(/(?<!\bla\s)\bmanana\b/)) return day(addDays(now, 1), 'Mañana')
  if (src.take(/\b(?:hoy|esta\s+(?:tarde|noche|manana))\b/)) return day(now, 'Hoy')

  let m = src.take(new RegExp(`\\bdentro\\s+de\\s+(${NUM})\\s+(dias?|semanas?)\\b`))
  if (m) {
    const n = numberOf(m[1])
    const days = m[2].startsWith('semana') ? n * 7 : n
    return day(addDays(now, days), `En ${n} ${m[2]}`)
  }

  m = src.take(new RegExp(`\\b(?:el\\s+)?(?:dia\\s+)?(\\d{1,2})\\s+de\\s+(${MONTHS.join('|')})\\b`))
  if (m) {
    const d = Number(m[1])
    const mo = MONTHS.indexOf(m[2])
    let year = now.getFullYear()
    const candidate = new Date(year, mo, d)
    if (candidate < new Date(year, now.getMonth(), now.getDate())) year++
    return day(new Date(year, mo, d), `${d} de ${m[2]}`)
  }

  m = src.take(
    /\b(?:el\s+|este\s+)?(lunes|martes|miercoles|jueves|viernes|sabado|domingo)(?:\s+que\s+viene)?\b/,
  )
  if (m) {
    const name = m[1]
    return day(nextDay(now, WEEKDAYS[name]), name.charAt(0).toUpperCase() + name.slice(1))
  }
  if (src.take(/\b(?:la\s+)?(?:semana\s+que\s+viene|proxima\s+semana)\b/))
    return day(nextDay(now, 1), 'Lunes')
  return null
}

// ---------------------------------------------------------------- repetición
const BYDAY: Record<string, string> = {
  lunes: 'MO',
  martes: 'TU',
  miercoles: 'WE',
  jueves: 'TH',
  viernes: 'FR',
  sabado: 'SA',
  domingo: 'SU',
}
const DAY_NAMES = Object.keys(BYDAY).join('|')
const DAY_ORDER = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

/** "cada lunes y jueves", "todos los días", "cada semana", "cada mes", "de lunes a viernes". */
function takeRecurrence(src: Source): { rule: string; label: string } | null {
  if (src.take(/\b(?:de\s+lunes\s+a\s+viernes|entre\s+semana|los\s+dias\s+laborables)\b/))
    return { rule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', label: 'De lunes a viernes' }
  if (src.take(/\b(?:todos\s+los\s+dias|cada\s+dia|diariamente)\b/))
    return { rule: 'FREQ=DAILY', label: 'Cada día' }
  if (src.take(/\b(?:todos\s+los\s+meses|cada\s+mes|mensualmente)\b/))
    return { rule: 'FREQ=MONTHLY', label: 'Cada mes' }
  const m = src.take(
    new RegExp(`\\b(?:cada|todos\\s+los|todas\\s+las|los)\\s+((?:${DAY_NAMES})(?:s)?(?:(?:\\s*,\\s*|\\s+y\\s+)(?:${DAY_NAMES})(?:s)?)*)\\b`),
  )
  if (m) {
    const codes = [...m[1].matchAll(new RegExp(`(${DAY_NAMES})`, 'g'))].map((x) => BYDAY[x[1]])
    const sorted = [...new Set(codes)].sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b))
    return { rule: `FREQ=WEEKLY;BYDAY=${sorted.join(',')}`, label: 'Cada semana' }
  }
  if (src.take(/\b(?:cada\s+semana|semanalmente|todas\s+las\s+semanas)\b/))
    return { rule: 'FREQ=WEEKLY', label: 'Cada semana' }
  return null
}

// ---------------------------------------------------------------- limpieza
const LEADING_FILLER = new RegExp(
  '^[\\s,.:;-]*(?:(?:por\\s+favor|oye|vale|ok|venga)[\\s,]+)?' +
    '(?:recuerdame(?:\\s+que)?|recuerda(?:\\s+que)?|apuntame(?:\\s+que)?|' +
    '(?:anade|crea|crear|agrega|pon|apunta)(?:\\s+(?:una|la))?\\s+(?:nueva\\s+)?tarea(?:\\s+(?:para|de|que))?|' +
    'nueva\\s+tarea(?:\\s+(?:para|de|que))?|tarea|tengo\\s+que|hay\\s+que|necesito|me\\s+toca)\\b[\\s,.:;-]*',
)

function tidyTitle(raw: string): string {
  let t = raw
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:])/g, '$1')
    .trim()
  // restos sueltos de la hora/fecha: "…para", "…el", "…a las", comas finales
  for (let i = 0; i < 3; i++) {
    t = t
      .replace(/(?:^|\s)(?:para|el|la|a|de|y|durante|por favor)[\s,.;:]*$/i, '')
      .replace(/[\s,.;:]+$/, '')
      .replace(/^[\s,.;:]+/, '')
  }
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/**
 * Interpreta texto libre en español (escrito o dictado) para crear tareas.
 *   "Llamar a Ana mañana ~15"                        → mañana, 15 min
 *   "Llamar a Laura mañana a las diez, unos veinte minutos" → mañana 10:00, 20 min
 *   "Recuérdame revisar el contrato el lunes"        → próximo lunes
 *   "Idea para la landing"                           → sin fecha (backlog)
 */
export function parseTaskInput(input: string, now = new Date()): ParsedTask {
  const src = new Source(` ${input.trim()} `, fold(` ${input.trim()} `))

  src.take(LEADING_FILLER)

  // Orden importa: la hora se quita antes que el día ("a las 10 de la mañana" ≠ "mañana").
  const recurrence = takeRecurrence(src)
  const time = takeTime(src)
  const estimateMinutes = takeDuration(src)
  const day = takeDay(src, now)

  return {
    title: tidyTitle(src.raw),
    plannedDate: day?.date ?? null,
    estimateMinutes,
    dayLabel: recurrence?.label ?? day?.label ?? null,
    time,
    recurrence: recurrence?.rule ?? null,
  }
}

/**
 * Fecha límite (ISO) de una tarea con hora. Sin día explícito, es hoy; si esa hora ya pasó, mañana.
 * Devuelve también el día en el que queda planificada.
 */
export function resolveSchedule(
  parsed: Pick<ParsedTask, 'plannedDate' | 'time'>,
  now = new Date(),
): { plannedDate: string | null; dueAt: string | null } {
  if (!parsed.time) return { plannedDate: parsed.plannedDate, dueAt: null }
  const [h, m] = parsed.time.split(':').map(Number)
  const base = parsed.plannedDate ? new Date(`${parsed.plannedDate}T00:00:00`) : new Date(now)
  base.setHours(h, m, 0, 0)
  if (!parsed.plannedDate && base.getTime() < now.getTime()) base.setDate(base.getDate() + 1)
  return { plannedDate: toDateString(base), dueAt: base.toISOString() }
}

/** Campos de la tarea a crear a partir de lo interpretado (día de reserva si el texto no dice ninguno). */
export function scheduleOptions(
  parsed: ParsedTask,
  fallbackDay: string | null,
  now = new Date(),
): {
  planned_date: string | null
  due_at: string | null
  estimate_minutes: number
  recurrence_rule: string | null
} {
  // Una serie es una plantilla sin día: las ocurrencias se generan solas (ver tasks/model/recurrence)
  if (parsed.recurrence) {
    return {
      planned_date: null,
      due_at: null,
      estimate_minutes: parsed.estimateMinutes ?? 30,
      recurrence_rule: parsed.recurrence,
    }
  }
  const { plannedDate, dueAt } = resolveSchedule(parsed, now)
  return {
    recurrence_rule: null,
    planned_date: plannedDate ?? fallbackDay,
    due_at: dueAt,
    estimate_minutes: parsed.estimateMinutes ?? 30,
  }
}
