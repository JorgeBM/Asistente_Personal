// Orquestación: token → correos nuevos → metadatos → IA → sugerencias (+ auto-aprobación).
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { syncCalendars, type CalendarSummary } from './calendar-sync.ts'
import { extractTasks, type ExtractContext } from './extract.ts'
import { HttpError } from './http.ts'
import { fetchMessage, fetchNewMail, MAX_MESSAGES_PER_SYNC } from './mail.ts'
import { shouldAnalyze, type MailItem } from './mail-model.ts'
import { refreshAccessToken, type Provider } from './providers.ts'

export interface Account {
  id: string
  user_id: string
  provider: Provider
  email_address: string
  sync_cursor: string | null
  ignored_senders: string[]
  ignored_labels: string[]
  scopes: string[] | null
}

export interface SyncSummary {
  account_id: string
  fetched: number
  stored: number
  analyzed: number
  suggestions: number
  auto_approved: number
  calendar?: CalendarSummary | null
  error?: string
}

const AI_CONCURRENCY = 3

async function accessTokenFor(db: SupabaseClient, account: Account): Promise<string> {
  const { data: refresh, error } = await db.rpc('get_account_refresh_token', { p_account_id: account.id })
  if (error) throw new Error(error.message)
  if (!refresh)
    throw new HttpError(401, 'Falta el token de acceso: vuelve a conectar la cuenta', 'needs_reauth')
  const tokens = await refreshAccessToken(account.provider, refresh as string)
  // Microsoft (y a veces Google) rotan el refresh token.
  if (tokens.refresh_token && tokens.refresh_token !== refresh) {
    await db.rpc('set_account_refresh_token', { p_account_id: account.id, p_token: tokens.refresh_token })
  }
  return tokens.access_token
}

async function extractContext(db: SupabaseClient, userId: string): Promise<ExtractContext> {
  const { data } = await db.from('profiles').select('timezone, display_name').eq('id', userId).single()
  return {
    now: new Date(),
    timezone: data?.timezone ?? 'Europe/Madrid',
    userName: data?.display_name ?? null,
  }
}

/** Analiza con IA y guarda las sugerencias de un correo ya almacenado. */
async function analyze(
  db: SupabaseClient,
  account: Account,
  messageId: string,
  mail: MailItem,
  ctx: ExtractContext,
): Promise<{ suggestions: number; autoApproved: number }> {
  const { rows, model } = await extractTasks(mail, ctx)
  let suggestions = 0
  let autoApproved = 0
  for (const row of rows) {
    const { data, error } = await db
      .from('ai_suggestions')
      .insert({ ...row, user_id: account.user_id, email_message_id: messageId, model })
      .select('id')
      .single()
    if (error) {
      if (error.code === '23505') continue // misma tarea del mismo correo
      throw new Error(error.message)
    }
    suggestions++
    const { data: rule } = await db.rpc('apply_auto_approve_rules', { p_suggestion_id: data.id })
    if (rule) autoApproved++
  }
  await db.from('email_messages').update({ processed_at: new Date().toISOString() }).eq('id', messageId)
  return { suggestions, autoApproved }
}

async function inBatches<T>(items: T[], size: number, fn: (t: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn))
}

export async function syncAccount(
  db: SupabaseClient,
  account: Account,
  opts: { fetchNew: boolean } = { fetchNew: true },
): Promise<SyncSummary> {
  const summary: SyncSummary = {
    account_id: account.id,
    fetched: 0,
    stored: 0,
    analyzed: 0,
    suggestions: 0,
    auto_approved: 0,
  }
  try {
    const token = await accessTokenFor(db, account)
    const byProviderId = new Map<string, MailItem>()

    if (opts.fetchNew) {
      const res = await fetchNewMail(account.provider, token, account.sync_cursor)
      summary.fetched = res.items.length
      const relevant = res.items.filter((m) => shouldAnalyze(m, account, account.email_address))
      for (const m of relevant) byProviderId.set(m.providerMessageId, m)
      if (relevant.length) {
        // Solo metadatos mínimos (CLAUDE.md §4.2): el cuerpo NO se guarda.
        const { data, error } = await db
          .from('email_messages')
          .upsert(
            relevant.map((m) => ({
              user_id: account.user_id,
              account_id: account.id,
              provider_message_id: m.providerMessageId,
              provider_thread_id: m.threadId,
              from_name: m.fromName,
              from_address: m.fromAddress,
              subject: m.subject,
              snippet: m.snippet,
              received_at: m.receivedAt,
              web_link: m.webLink,
            })),
            { onConflict: 'account_id,provider_message_id', ignoreDuplicates: true },
          )
          .select('id')
        if (error) throw new Error(error.message)
        summary.stored = data?.length ?? 0
      }
      // El cursor avanza ya: aunque la IA falle, los correos quedan guardados como pendientes.
      await db.from('email_accounts').update({ sync_cursor: res.cursor }).eq('id', account.id)
    }

    // Analiza todo lo pendiente (nuevos + los que fallaron en una pasada anterior).
    const { data: pending, error: pendErr } = await db
      .from('email_messages')
      .select('id, provider_message_id')
      .eq('account_id', account.id)
      .is('processed_at', null)
      .order('received_at', { ascending: false })
      .limit(MAX_MESSAGES_PER_SYNC)
    if (pendErr) throw new Error(pendErr.message)

    if (pending?.length) {
      const ctx = await extractContext(db, account.user_id)
      await inBatches(pending, AI_CONCURRENCY, async (p) => {
        const mail =
          byProviderId.get(p.provider_message_id) ??
          (await fetchMessage(account.provider, token, p.provider_message_id))
        if (!mail) {
          // Borrado en el buzón: se marca como procesado para no reintentar.
          await db.from('email_messages').update({ processed_at: new Date().toISOString() }).eq('id', p.id)
          return
        }
        const r = await analyze(db, account, p.id, mail, ctx)
        summary.analyzed++
        summary.suggestions += r.suggestions
        summary.auto_approved += r.autoApproved
      })
    }

    // Calendarios: un fallo aquí no debe romper el correo (queda como aviso en la cuenta).
    let calendarWarning: string | null = null
    try {
      summary.calendar = await syncCalendars(db, account, token)
      calendarWarning = summary.calendar?.error ? `Calendario: ${summary.calendar.error}` : null
    } catch (e) {
      calendarWarning = `Calendario: ${e instanceof Error ? e.message : 'error desconocido'}`
    }

    await db
      .from('email_accounts')
      .update({ last_synced_at: new Date().toISOString(), last_error: calendarWarning, status: 'active' })
      .eq('id', account.id)
  } catch (e) {
    const reauth = e instanceof HttpError && e.code === 'needs_reauth'
    summary.error = e instanceof Error ? e.message : 'Error desconocido'
    await db
      .from('email_accounts')
      .update({ last_error: summary.error, ...(reauth ? { status: 'needs_reauth' } : {}) })
      .eq('id', account.id)
  } finally {
    // Libera la reserva de claim_accounts_for_sync (si no, caduca sola a los 3 min).
    await db.from('email_accounts').update({ sync_lease_until: null }).eq('id', account.id)
  }
  return summary
}
