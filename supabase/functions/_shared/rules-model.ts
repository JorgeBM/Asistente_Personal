// Extractor de tareas SIN IA (gratuito): reglas para peticiones en español (y algo de inglés).
// Se usa cuando no hay ANTHROPIC_API_KEY. Lógica pura: se prueba con Vitest.
import { normalizeExtraction, type SuggestionRow } from './extract-model.ts'
import type { MailItem } from './mail-model.ts'

export const RULES_MODEL = 'reglas-v1'
const MAX_TASKS = 3
const DEFAULT_HOUR = 18

// ---------------------------------------------------------------- texto
const ACCENTS: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u', ñ: 'n' }
/** Minúsculas sin tildes, CONSERVANDO la longitud (los índices valen para el original). */
export const fold = (s: string) => s.toLowerCase().replace(/[áéíóúüñ]/g, (c) => ACCENTS[c] ?? c)

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const NOISE =
  /no (responda|conteste)|este (correo|mensaje) (es|ha sido|y sus)|confidencial|unsubscribe|darse de baja|privacidad|aviso legal/

/** Frases del cuerpo (sin firma ni líneas larguísimas de avisos legales). */
export function sentences(body: string): string[] {
  const cut = body.split(/\n--\s*\n|\n__+\n/)[0]
  return cut
    .split(/(?<=[.?!])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 8 && s.length <= 300 && !NOISE.test(fold(s)))
}

// ---------------------------------------------------------------- verbos
const IMPERATIVE: Record<string, string> = {
  envia: 'enviar',
  manda: 'mandar',
  revisa: 'revisar',
  confirma: 'confirmar',
  llama: 'llamar',
  paga: 'pagar',
  responde: 'responder',
  contesta: 'contestar',
  firma: 'firmar',
  agenda: 'agendar',
  prepara: 'preparar',
  reenvia: 'reenviar',
  actualiza: 'actualizar',
  completa: 'completar',
  rellena: 'rellenar',
  sube: 'subir',
  comparte: 'compartir',
  di: 'decir',
  avisa: 'avisar',
  mira: 'revisar',
  haz: 'hacer',
  pasa: 'pasar',
  reserva: 'reservar',
  compra: 'comprar',
  trae: 'traer',
  busca: 'buscar',
  echa: 'revisar',
  escribe: 'escribir',
  lee: 'leer',
  organiza: 'organizar',
  entrega: 'entregar',
  termina: 'terminar',
  valida: 'validar',
  aprueba: 'aprobar',
  cambia: 'cambiar',
  anade: 'añadir',
  apunta: 'apuntar',
  recoge: 'recoger',
}
const SUBJUNCTIVE: Record<string, string> = {
  envies: 'enviar',
  mandes: 'mandar',
  revises: 'revisar',
  confirmes: 'confirmar',
  llames: 'llamar',
  pagues: 'pagar',
  respondas: 'responder',
  contestes: 'contestar',
  firmes: 'firmar',
  agendes: 'agendar',
  prepares: 'preparar',
  reenvies: 'reenviar',
  actualices: 'actualizar',
  completes: 'completar',
  rellenes: 'rellenar',
  subas: 'subir',
  compartas: 'compartir',
  digas: 'decir',
  avises: 'avisar',
  mires: 'revisar',
  hagas: 'hacer',
  pases: 'pasar',
  reserves: 'reservar',
  compres: 'comprar',
  traigas: 'traer',
  busques: 'buscar',
  escribas: 'escribir',
  leas: 'leer',
  organices: 'organizar',
  entregues: 'entregar',
  termines: 'terminar',
  valides: 'validar',
  apruebes: 'aprobar',
  cambies: 'cambiar',
  anadas: 'añadir',
  apuntes: 'apuntar',
  recojas: 'recoger',
  veas: 'ver',
  des: 'dar',
  llegues: 'llegar',
  echas: 'revisar',
  eches: 'revisar',
}
const ENGLISH: Record<string, string> = {
  send: 'enviar',
  review: 'revisar',
  check: 'revisar',
  confirm: 'confirmar',
  call: 'llamar',
  pay: 'pagar',
  reply: 'responder',
  answer: 'responder',
  sign: 'firmar',
  schedule: 'agendar',
  prepare: 'preparar',
  forward: 'reenviar',
  update: 'actualizar',
  complete: 'completar',
  fill: 'rellenar',
  upload: 'subir',
  share: 'compartir',
  book: 'reservar',
  let: 'avisar',
}
const CLITIC = /(selo|sela|melo|mela|noslo|nosla|me|nos|lo|la|los|las|le|les|te)$/

/** 'enviármelo' → 'enviar', 'envíame' → 'enviar', 'me envíes' → 'enviar'; null si no lo reconoce. */
export function toInfinitive(word: string): string | null {
  const w = fold(word).replace(/[^a-z]/g, '')
  if (!w) return null
  if (ENGLISH[w]) return ENGLISH[w]
  if (SUBJUNCTIVE[w]) return SUBJUNCTIVE[w]
  if (IMPERATIVE[w]) return IMPERATIVE[w]
  const bare = w.replace(CLITIC, '')
  if (/(ar|er|ir)$/.test(w) && w.length > 3) return w
  if (bare !== w && /(ar|er|ir)$/.test(bare) && bare.length > 3) return bare
  if (bare !== w && IMPERATIVE[bare]) return IMPERATIVE[bare]
  return null
}

const ESTIMATES: Record<string, number> = {
  llamar: 15,
  responder: 10,
  contestar: 10,
  confirmar: 5,
  avisar: 5,
  decir: 5,
  enviar: 15,
  mandar: 15,
  reenviar: 5,
  revisar: 30,
  preparar: 60,
  firmar: 10,
  pagar: 10,
  agendar: 10,
  reservar: 10,
  completar: 30,
  rellenar: 15,
  actualizar: 20,
  escribir: 30,
  leer: 20,
}

// ---------------------------------------------------------------- fechas
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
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

interface Ymd {
  y: number
  m: number
  d: number
}

function localToday(now: Date, tz: string): Ymd & { wd: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      weekday: 'short',
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  )
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day), wd }
}

const addDays = (t: Ymd, n: number): Ymd => {
  const dt = new Date(Date.UTC(t.y, t.m - 1, t.d + n))
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() }
}

/** Minutos de diferencia entre la hora local de `tz` y UTC en ese instante. */
function tzOffset(utcMs: number, tz: string): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    })
      .formatToParts(new Date(utcMs))
      .map((x) => [x.type, x.value]),
  )
  const asUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute))
  return Math.round((asUtc - utcMs) / 60000)
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Fecha/hora local de `tz` → ISO 8601 con desplazamiento (p. ej. 2026-12-10T18:00:00+01:00). */
export function zonedIso(day: Ymd, hour: number, minute: number, tz: string): string {
  const guess = Date.UTC(day.y, day.m - 1, day.d, hour, minute)
  const off = tzOffset(guess - tzOffset(guess, tz) * 60000, tz)
  const sign = off >= 0 ? '+' : '-'
  const a = Math.abs(off)
  return `${day.y}-${pad(day.m)}-${pad(day.d)}T${pad(hour)}:${pad(minute)}:00${sign}${pad(Math.floor(a / 60))}:${pad(a % 60)}`
}

export interface Deadline {
  iso: string
  start: number
  end: number
}

/** Busca un plazo en una frase ya normalizada con `fold`. */
export function findDeadline(text: string, now: Date, tz: string): Deadline | null {
  const today = localToday(now, tz)
  let day: Ymd | null = null
  let m: RegExpExecArray | null
  let start = -1
  let end = -1
  const take = (r: RegExpExecArray) => {
    start = r.index
    end = r.index + r[0].length
  }

  if ((m = /\b(?:(?:antes de|para|hasta)\s+)?pasado manana\b/.exec(text))) {
    day = addDays(today, 2)
    take(m)
  } else if ((m = /\b(?:(?:antes de|para|hasta)\s+)?(?<!la\s)manana\b/.exec(text))) {
    day = addDays(today, 1)
    take(m)
  } else if ((m = /\b(?:(?:antes de|para|hasta)\s+)?(?:hoy|esta tarde|esta noche|today)\b/.exec(text))) {
    day = today
    take(m)
  } else if (
    (m = new RegExp(`\\b(?:(?:antes del?|para el|hasta el|el|este)\\s+)?(${WEEKDAYS.join('|')})\\b`).exec(
      text,
    ))
  ) {
    const target = WEEKDAYS.indexOf(m[1])
    const diff = (target - today.wd + 7) % 7 || 7
    day = addDays(today, diff)
    take(m)
  } else if (
    (m = new RegExp(
      `\\b(?:(?:antes del?|para el|hasta el|el)\\s+)?(\\d{1,2}) de (${MONTHS.join('|')})\\b`,
    ).exec(text))
  ) {
    const d = Number(m[1])
    const mo = MONTHS.indexOf(m[2]) + 1
    const y = mo < today.m || (mo === today.m && d < today.d) ? today.y + 1 : today.y
    day = { y, m: mo, d }
    take(m)
  } else if (
    (m = /\b(?:(?:antes del?|para el|hasta el|el)\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(text))
  ) {
    const d = Number(m[1])
    const mo = Number(m[2])
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      let y = m[3] ? Number(m[3]) : today.y
      if (y < 100) y += 2000
      if (!m[3] && (mo < today.m || (mo === today.m && d < today.d))) y++
      day = { y, m: mo, d }
      take(m)
    }
  } else if ((m = /\b(?:(?:antes de|para)\s+)?(?:fin|final) de (?:mes)\b/.exec(text))) {
    const last = new Date(Date.UTC(today.y, today.m, 0)).getUTCDate()
    day = { y: today.y, m: today.m, d: last }
    take(m)
  } else if ((m = /\b(?:(?:antes de|para)\s+)?(?:esta semana|fin de semana)\b/.exec(text))) {
    day = addDays(today, (5 - today.wd + 7) % 7)
    take(m)
  } else if ((m = /\b(?:la semana que viene|la proxima semana|next week)\b/.exec(text))) {
    day = addDays(today, (1 - today.wd + 7) % 7 || 7)
    take(m)
  }
  if (!day) return null

  let hour = DEFAULT_HOUR
  let minute = 0
  const t = /\ba las (\d{1,2})(?:[:.](\d{2}))?\b|\b(\d{1,2}):(\d{2})\s*h?\b/.exec(text)
  if (t) {
    const h = Number(t[1] ?? t[3])
    const mi = Number(t[2] ?? t[4] ?? 0)
    if (h <= 23 && mi <= 59) {
      hour = h < 8 && /tarde|pm/.test(text) ? h + 12 : h
      minute = mi
      if (Math.abs(t.index - end) < 4) end = t.index + t[0].length
    }
  }
  return { iso: zonedIso(day, hour, minute, tz), start, end }
}

// ---------------------------------------------------------------- peticiones
interface Trigger {
  re: RegExp
  confidence: number
  subjunctive?: boolean
  needsAsk?: boolean
}

const TRIGGERS: Trigger[] = [
  {
    re: /(?:me |nos |le )?(?:puedes|podrias|podria usted|puede usted|podeis|pueden|podrian|seria posible|te importaria|te importa)\s+(?:por favor\s+)?/,
    confidence: 0.75,
    needsAsk: true,
  },
  {
    re: /(?:necesito|necesitamos|quiero|queria pedirte|te pido|le pido|te agradeceria|le agradeceria|es necesario|seria bueno|haria falta)\s+que\s+(?:me |nos |le |lo |la )?/,
    confidence: 0.7,
    subjunctive: true,
  },
  {
    re: /(?:recuerda|acuerdate de|no olvides|no te olvides de|tienes que|tendrias que|deberias|debes|hay que|tienes pendiente)\s+(?:que\s+)?/,
    confidence: 0.65,
  },
  {
    re: /(?:can you|could you|would you|please|i need you to|don't forget to|remember to)\s+/,
    confidence: 0.65,
  },
  {
    re: /^(?:por favor,?\s+|porfa,?\s+)?(?=(?:envia|manda|revisa|confirma|llama|paga|responde|contesta|firma|agenda|prepara|reenvia|actualiza|completa|rellena|sube|comparte|dime|avisa|mira|haz|pasa|reserva|echa|escribe|valida|aprueba)\p{L}*\b)/u,
    confidence: 0.6,
  },
]

function cleanAction(s: string): string {
  return s
    .replace(/[¿?¡!]+/g, '')
    .replace(/,?\s*(por favor|porfa|gracias|please|thanks)\.?\s*$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s,.;:]+$/, '')
    .trim()
}

/** Tareas detectadas en un correo, ya validadas con el mismo esquema que las de la IA. */
export function extractWithRules(
  mail: Pick<MailItem, 'fromName' | 'fromAddress' | 'subject' | 'bodyText'>,
  ctx: { now: Date; timezone: string },
): SuggestionRow[] {
  const subjectFold = fold(mail.subject ?? '')
  const subjectDeadline = findDeadline(subjectFold, ctx.now, ctx.timezone)
  const urgentMail = /urgente|asap|cuanto antes|lo antes posible|inmediato/.test(subjectFold)
  const who = mail.fromName ?? mail.fromAddress ?? 'remitente'
  const tasks = []
  const seen = new Set<string>()

  for (const original of sentences(mail.bodyText)) {
    const f = fold(original)
    for (const tr of TRIGGERS) {
      const hit = tr.re.exec(f)
      if (!hit) continue
      if (tr.needsAsk && !/[?]|por favor|porfa/.test(f)) continue
      const from = hit.index + hit[0].length
      let action = original.slice(from)
      const deadline = findDeadline(f, ctx.now, ctx.timezone)
      if (deadline && deadline.start >= from) {
        const cut = original.slice(from, deadline.start) + original.slice(deadline.end)
        action = cut
      }
      action = cleanAction(action)
      const [first = '', ...rest] = action.split(' ')
      const verb = toInfinitive(first)
      if (!verb && action.split(' ').length < 2) break
      const title = verb ? capitalize([verb, ...rest].join(' ')) : capitalize(action)
      if (seen.has(fold(title))) break
      seen.add(fold(title))
      const urgent = urgentMail || /urgente|asap|cuanto antes|lo antes posible/.test(f)
      const due = deadline?.iso ?? subjectDeadline?.iso ?? null
      tasks.push({
        title: title.length > 80 ? `${title.slice(0, 79).trimEnd()}…` : title,
        notes: `Pedido por ${who}${mail.subject ? ` en «${mail.subject}»` : ''}. Detectado por reglas (sin IA).`,
        due_at: due,
        estimate_minutes: verb ? (ESTIMATES[verb] ?? null) : null,
        priority: urgent ? 3 : due ? 2 : 1,
        confidence: Math.min(0.9, tr.confidence + (due ? 0.05 : 0) - (verb ? 0 : 0.2)),
        source_excerpt: original,
      })
      break
    }
    if (tasks.length >= MAX_TASKS) break
  }
  return normalizeExtraction({ tasks })
}
