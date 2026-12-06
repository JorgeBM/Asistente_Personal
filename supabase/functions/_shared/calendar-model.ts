// Lógica pura de calendarios externos: convierte eventos de Google / Microsoft Graph
// en filas de time_blocks (sin red ni base de datos, para poder probarla).

export interface ExternalBlock {
  external_id: string
  title: string
  starts_at: string
  ends_at: string
  all_day: boolean
  location: string | null
  meeting_url: string | null
}

export const TITLE_MAX = 300
export const FALLBACK_TITLE = '(Sin título)'

const DAY_MS = 86_400_000

const cleanTitle = (s: unknown): string => {
  const t = typeof s === 'string' ? s.trim() : ''
  return (t || FALLBACK_TITLE).slice(0, TITLE_MAX)
}
const optional = (s: unknown, max: number): string | null => {
  const t = typeof s === 'string' ? s.trim() : ''
  return t ? t.slice(0, max) : null
}

/** Solo se aceptan enlaces http(s) para las videollamadas. */
export const safeUrl = (s: unknown): string | null => {
  if (typeof s !== 'string') return null
  try {
    const u = new URL(s.trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString().slice(0, 1000) : null
  } catch {
    return null
  }
}

/** Día completo: el proveedor da el final exclusivo (medianoche del día siguiente); aquí se
 *  deja en el último minuto del último día para que `ends_at` caiga en el día correcto. */
function allDayRange(
  startDay: string,
  endDayExclusive: string | null,
): { starts_at: string; ends_at: string } {
  const start = Date.parse(`${startDay}T00:00:00Z`)
  const endExcl = endDayExclusive ? Date.parse(`${endDayExclusive}T00:00:00Z`) : start + DAY_MS
  const end = Math.max(endExcl, start + DAY_MS) - 60_000
  return { starts_at: new Date(start).toISOString(), ends_at: new Date(end).toISOString() }
}

// ---------------------------------------------------------------- Google Calendar
export interface GoogleEvent {
  id?: string
  status?: string
  summary?: string
  location?: string
  hangoutLink?: string
  conferenceData?: { entryPoints?: { entryPointType?: string; uri?: string }[] }
  start?: { date?: string; dateTime?: string }
  end?: { date?: string; dateTime?: string }
}

export function googleEventToBlock(ev: GoogleEvent): ExternalBlock | null {
  if (!ev.id || ev.status === 'cancelled' || !ev.start) return null
  const video = ev.conferenceData?.entryPoints?.find((e) => e.entryPointType === 'video')?.uri
  const common = {
    external_id: ev.id,
    title: cleanTitle(ev.summary),
    location: optional(ev.location, 300),
    meeting_url: safeUrl(ev.hangoutLink ?? video),
  }
  if (ev.start.date) {
    return { ...common, all_day: true, ...allDayRange(ev.start.date, ev.end?.date ?? null) }
  }
  if (!ev.start.dateTime || !ev.end?.dateTime) return null
  const s = Date.parse(ev.start.dateTime)
  const e = Date.parse(ev.end.dateTime)
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return null
  return {
    ...common,
    all_day: false,
    starts_at: new Date(s).toISOString(),
    ends_at: new Date(e).toISOString(),
  }
}

// ---------------------------------------------------------------- Microsoft Graph
export interface GraphEvent {
  id?: string
  subject?: string
  isCancelled?: boolean
  isAllDay?: boolean
  location?: { displayName?: string }
  onlineMeeting?: { joinUrl?: string } | null
  start?: { dateTime?: string }
  end?: { dateTime?: string }
}

/** Graph devuelve "2026-12-05T10:00:00.0000000" sin zona: con `Prefer: outlook.timezone="UTC"` es UTC. */
const graphUtc = (s: string) => Date.parse(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : `${s}Z`)

export function graphEventToBlock(ev: GraphEvent): ExternalBlock | null {
  if (!ev.id || ev.isCancelled || !ev.start?.dateTime || !ev.end?.dateTime) return null
  const s = graphUtc(ev.start.dateTime)
  const e = graphUtc(ev.end.dateTime)
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return null
  const common = {
    external_id: ev.id,
    title: cleanTitle(ev.subject),
    location: optional(ev.location?.displayName, 300),
    meeting_url: safeUrl(ev.onlineMeeting?.joinUrl),
  }
  if (ev.isAllDay) {
    const day = (t: number) => new Date(t).toISOString().slice(0, 10)
    return { ...common, all_day: true, ...allDayRange(day(s), day(e)) }
  }
  return {
    ...common,
    all_day: false,
    starts_at: new Date(s).toISOString(),
    ends_at: new Date(e).toISOString(),
  }
}

// ---------------------------------------------------------------- Utilidades
export const CALENDAR_COLORS = ['blue', 'violet', 'teal', 'pink', 'amber', 'green', 'red', 'slate'] as const

/** ¿La cuenta concedió permiso de calendario? (Google permite desmarcarlo en la pantalla de consentimiento.) */
export function hasCalendarScope(scopes: string[] | null | undefined): boolean {
  return (scopes ?? []).some((s) => /calendars?\.(readonly|read)\b/i.test(s))
}

/** Calendarios que no son "de verdad" (festivos, cumpleaños…): se crean desactivados. */
export const isNoiseCalendar = (providerId: string) => /#(holiday|contacts|weather)@/.test(providerId)

/** Ventana de sincronización: una semana atrás y dos meses adelante. */
export function syncWindow(now: Date): { from: string; to: string } {
  return {
    from: new Date(now.getTime() - 7 * DAY_MS).toISOString(),
    to: new Date(now.getTime() + 60 * DAY_MS).toISOString(),
  }
}

export interface ExistingBlock {
  id: string
  external_id: string
  title: string | null
  starts_at: string
  ends_at: string
  all_day: boolean
  location: string | null
  meeting_url: string | null
  deleted_at: string | null
}

export interface BlockDiff {
  insert: ExternalBlock[]
  update: { id: string; block: ExternalBlock }[]
  remove: string[]
}

const sameInstant = (a: string, b: string) => Date.parse(a) === Date.parse(b)

/** Compara lo recibido con lo guardado (solo dentro de la ventana) y devuelve el mínimo de cambios. */
export function diffBlocks(incoming: ExternalBlock[], existing: ExistingBlock[]): BlockDiff {
  const byId = new Map(existing.map((e) => [e.external_id, e]))
  const seen = new Set<string>()
  const diff: BlockDiff = { insert: [], update: [], remove: [] }
  for (const b of incoming) {
    if (seen.has(b.external_id)) continue
    seen.add(b.external_id)
    const cur = byId.get(b.external_id)
    if (!cur) diff.insert.push(b)
    else if (
      cur.deleted_at ||
      cur.title !== b.title ||
      !sameInstant(cur.starts_at, b.starts_at) ||
      !sameInstant(cur.ends_at, b.ends_at) ||
      cur.all_day !== b.all_day ||
      cur.location !== b.location ||
      cur.meeting_url !== b.meeting_url
    ) {
      diff.update.push({ id: cur.id, block: b })
    }
  }
  for (const e of existing) if (!e.deleted_at && !seen.has(e.external_id)) diff.remove.push(e.id)
  return diff
}
