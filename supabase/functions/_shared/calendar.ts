// Lectura de calendarios: Google Calendar y Microsoft Graph (solo lectura).
import { HttpError } from './http.ts'
import {
  googleEventToBlock,
  graphEventToBlock,
  type ExternalBlock,
  type GoogleEvent,
  type GraphEvent,
} from './calendar-model.ts'
import type { Provider } from './providers.ts'

export interface RemoteCalendar {
  id: string
  name: string
}

const MAX_EVENTS_PER_CALENDAR = 1000
const MAX_PAGES = 10

async function getJson(url: string, token: string, headers: Record<string, string> = {}) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, ...headers } })
  if (res.status === 401 || res.status === 403) {
    // 403 en Google = API de Calendar sin activar o permiso no concedido.
    throw new HttpError(
      res.status,
      'Sin permiso para leer el calendario: vuelve a conectar la cuenta y marca el permiso de calendario',
      res.status === 401 ? 'needs_reauth' : 'calendar_forbidden',
    )
  }
  if (!res.ok) throw new Error(`El calendario respondió ${res.status}`)
  return res.json()
}

// ---------------------------------------------------------------- Google
const GCAL = 'https://www.googleapis.com/calendar/v3'

async function googleCalendars(token: string): Promise<RemoteCalendar[]> {
  const data = await getJson(`${GCAL}/users/me/calendarList?minAccessRole=reader&maxResults=50`, token)
  return ((data.items ?? []) as { id: string; summary?: string; summaryOverride?: string }[]).map((c) => ({
    id: c.id,
    name: c.summaryOverride ?? c.summary ?? c.id,
  }))
}

async function googleEvents(
  token: string,
  calId: string,
  from: string,
  to: string,
): Promise<ExternalBlock[]> {
  const out: ExternalBlock[] = []
  let pageToken = ''
  for (let page = 0; page < MAX_PAGES && out.length < MAX_EVENTS_PER_CALENDAR; page++) {
    const q = new URLSearchParams({
      timeMin: from,
      timeMax: to,
      singleEvents: 'true', // expande las repeticiones
      orderBy: 'startTime',
      maxResults: '250',
      fields: 'nextPageToken,items(id,status,summary,location,hangoutLink,conferenceData,start,end)',
      ...(pageToken ? { pageToken } : {}),
    })
    const data = await getJson(`${GCAL}/calendars/${encodeURIComponent(calId)}/events?${q}`, token)
    for (const ev of (data.items ?? []) as GoogleEvent[]) {
      const b = googleEventToBlock(ev)
      if (b) out.push(b)
    }
    if (!data.nextPageToken) break
    pageToken = data.nextPageToken
  }
  return out
}

// ---------------------------------------------------------------- Microsoft Graph
const GRAPH = 'https://graph.microsoft.com/v1.0/me'

async function graphCalendars(token: string): Promise<RemoteCalendar[]> {
  const data = await getJson(`${GRAPH}/calendars?$select=id,name&$top=50`, token)
  return ((data.value ?? []) as { id: string; name?: string }[]).map((c) => ({
    id: c.id,
    name: c.name ?? 'Calendario',
  }))
}

async function graphEvents(token: string, calId: string, from: string, to: string): Promise<ExternalBlock[]> {
  const out: ExternalBlock[] = []
  const q = new URLSearchParams({
    startDateTime: from,
    endDateTime: to,
    $top: '100',
    $select: 'id,subject,start,end,isAllDay,isCancelled,location,onlineMeeting',
  })
  let url: string | null = `${GRAPH}/calendars/${encodeURIComponent(calId)}/calendarView?${q}`
  for (let page = 0; url && page < MAX_PAGES && out.length < MAX_EVENTS_PER_CALENDAR; page++) {
    const data: { value?: GraphEvent[]; '@odata.nextLink'?: string } = await getJson(url, token, {
      Prefer: 'outlook.timezone="UTC"',
    })
    for (const ev of data.value ?? []) {
      const b = graphEventToBlock(ev)
      if (b) out.push(b)
    }
    url = data['@odata.nextLink'] ?? null
  }
  return out
}

// ---------------------------------------------------------------- API común
export const listCalendars = (p: Provider, token: string) =>
  p === 'gmail' ? googleCalendars(token) : graphCalendars(token)

export const listEvents = (p: Provider, token: string, calId: string, from: string, to: string) =>
  p === 'gmail' ? googleEvents(token, calId, from, to) : graphEvents(token, calId, from, to)
