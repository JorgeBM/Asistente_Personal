// Orquestación de calendarios de una cuenta: lista → eventos → cambios mínimos en time_blocks.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { listCalendars, listEvents } from './calendar.ts'
import {
  CALENDAR_COLORS,
  diffBlocks,
  hasCalendarScope,
  isNoiseCalendar,
  syncWindow,
  type ExistingBlock,
  type ExternalBlock,
} from './calendar-model.ts'
import { HttpError } from './http.ts'
import type { Provider } from './providers.ts'

/** Los calendarios cambian poco: no se vuelven a leer antes de este intervalo. */
const MIN_INTERVAL_MS = 5 * 60_000
const CHUNK = 200

interface CalendarAccount {
  id: string
  user_id: string
  provider: Provider
  scopes: string[] | null
}

interface Source {
  id: string
  provider_calendar_id: string
  color: string
  is_enabled: boolean
  last_synced_at: string | null
}

export interface CalendarSummary {
  calendars: number
  inserted: number
  updated: number
  removed: number
  error?: string
}

async function inChunks<T>(items: T[], fn: (chunk: T[]) => Promise<void>) {
  for (let i = 0; i < items.length; i += CHUNK) await fn(items.slice(i, i + CHUNK))
}

const fail = (what: string, error: { message: string } | null) => {
  if (error) throw new Error(`${what}: ${error.message}`)
}

async function syncSource(
  db: SupabaseClient,
  account: CalendarAccount,
  token: string,
  source: Source,
  window: { from: string; to: string },
  summary: CalendarSummary,
) {
  const incoming = await listEvents(
    account.provider,
    token,
    source.provider_calendar_id,
    window.from,
    window.to,
  )

  const { data, error } = await db
    .from('time_blocks')
    .select('id, external_id, title, starts_at, ends_at, all_day, location, meeting_url, deleted_at')
    .eq('calendar_source_id', source.id)
    .lt('starts_at', window.to)
    .gt('ends_at', window.from)
  fail('leer bloques', error)
  const diff = diffBlocks(incoming, (data ?? []) as ExistingBlock[])

  const row = (b: ExternalBlock) => ({
    title: b.title,
    starts_at: b.starts_at,
    ends_at: b.ends_at,
    all_day: b.all_day,
    location: b.location,
    meeting_url: b.meeting_url,
  })

  await inChunks(diff.insert, async (chunk) => {
    const { error } = await db.from('time_blocks').insert(
      chunk.map((b) => ({
        ...row(b),
        user_id: account.user_id,
        source: 'external',
        calendar_source_id: source.id,
        external_id: b.external_id,
        color: source.color,
      })),
    )
    fail('crear eventos', error)
  })
  for (const u of diff.update) {
    const { error } = await db
      .from('time_blocks')
      .update({ ...row(u.block), deleted_at: null })
      .eq('id', u.id)
    fail('actualizar evento', error)
  }
  await inChunks(diff.remove, async (ids) => {
    const { error } = await db
      .from('time_blocks')
      .update({ deleted_at: new Date().toISOString() })
      .in('id', ids)
    fail('borrar eventos', error)
  })

  summary.inserted += diff.insert.length
  summary.updated += diff.update.length
  summary.removed += diff.remove.length
  await db.from('calendar_sources').update({ last_synced_at: new Date().toISOString() }).eq('id', source.id)
}

/** Sincroniza todos los calendarios activados de una cuenta. Devuelve null si no hay nada que hacer. */
export async function syncCalendars(
  db: SupabaseClient,
  account: CalendarAccount,
  token: string,
  opts: { force?: boolean } = {},
): Promise<CalendarSummary | null> {
  if (!hasCalendarScope(account.scopes)) return null

  const { data: existing, error } = await db
    .from('calendar_sources')
    .select('id, provider_calendar_id, color, is_enabled, last_synced_at')
    .eq('account_id', account.id)
  fail('leer calendarios', error)
  let sources = (existing ?? []) as Source[]

  const enabled = sources.filter((s) => s.is_enabled)
  const fresh =
    sources.length > 0 &&
    enabled.every((s) => s.last_synced_at && Date.now() - Date.parse(s.last_synced_at) < MIN_INTERVAL_MS)
  if (fresh && !opts.force) return null

  const summary: CalendarSummary = { calendars: 0, inserted: 0, updated: 0, removed: 0 }
  try {
    // Calendarios nuevos del proveedor: se crean (los de festivos/cumpleaños, desactivados).
    const remote = await listCalendars(account.provider, token)
    const known = new Set(sources.map((s) => s.provider_calendar_id))
    const fresh = remote.filter((c) => !known.has(c.id))
    if (fresh.length) {
      const { error } = await db.from('calendar_sources').insert(
        fresh.map((c, i) => ({
          user_id: account.user_id,
          account_id: account.id,
          provider_calendar_id: c.id,
          name: c.name.slice(0, 200),
          color: CALENDAR_COLORS[(sources.length + i) % CALENDAR_COLORS.length],
          is_enabled: !isNoiseCalendar(c.id),
          counts_toward_load: !isNoiseCalendar(c.id),
        })),
      )
      fail('crear calendarios', error)
      const { data } = await db
        .from('calendar_sources')
        .select('id, provider_calendar_id, color, is_enabled, last_synced_at')
        .eq('account_id', account.id)
      sources = (data ?? []) as Source[]
    }

    // Calendarios que el proveedor ya no devuelve: se quitan (sus bloques se borran en cascada).
    const remoteIds = new Set(remote.map((c) => c.id))
    const gone = sources.filter((s) => !remoteIds.has(s.provider_calendar_id))
    if (gone.length) {
      await db
        .from('calendar_sources')
        .delete()
        .in(
          'id',
          gone.map((s) => s.id),
        )
      sources = sources.filter((s) => remoteIds.has(s.provider_calendar_id))
    }

    const window = syncWindow(new Date())
    for (const s of sources.filter((s) => s.is_enabled)) {
      summary.calendars++
      try {
        await syncSource(db, account, token, s, window, summary)
      } catch (e) {
        // Un calendario con problemas no impide sincronizar los demás, salvo si es de permisos.
        if (e instanceof HttpError) throw e
        summary.error = e instanceof Error ? e.message : 'Error desconocido'
      }
    }
  } catch (e) {
    summary.error = e instanceof Error ? e.message : 'Error desconocido'
    if (e instanceof HttpError && e.code === 'needs_reauth') throw e
  }
  return summary
}
