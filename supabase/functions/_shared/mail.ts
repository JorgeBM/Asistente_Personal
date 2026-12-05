// Lectura incremental de correo: Gmail (historyId) y Microsoft Graph (deltaLink).
import { HttpError } from './http.ts'
import {
  BODY_MAX,
  gmailBodyText,
  header,
  parseFrom,
  SNIPPET_MAX,
  stripQuoted,
  truncate,
  type GmailPart,
  type MailItem,
} from './mail-model.ts'
import type { Provider } from './providers.ts'

export const MAX_MESSAGES_PER_SYNC = 25
const FIRST_SYNC_DAYS = 2

export interface FetchResult {
  items: MailItem[]
  cursor: string | null
}

async function getJson(url: string, token: string, headers: Record<string, string> = {}) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, ...headers } })
  if (res.status === 401) throw new HttpError(401, 'Acceso al correo caducado', 'needs_reauth')
  return res
}

// ---------------------------------------------------------------- Gmail
const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me'

async function gmailMessage(token: string, id: string): Promise<MailItem | null> {
  const res = await getJson(`${GMAIL}/messages/${id}?format=full`, token)
  if (!res.ok) return null
  const m = await res.json()
  const from = parseFrom(header(m.payload as GmailPart, 'From'))
  return {
    providerMessageId: m.id,
    threadId: m.threadId ?? null,
    fromName: from.name,
    fromAddress: from.address,
    subject: header(m.payload, 'Subject'),
    snippet: m.snippet ? truncate(m.snippet, SNIPPET_MAX) : null,
    receivedAt: new Date(Number(m.internalDate)).toISOString(),
    webLink: `https://mail.google.com/mail/#all/${m.threadId ?? m.id}`,
    bodyText: truncate(stripQuoted(gmailBodyText(m.payload)), BODY_MAX),
    labels: m.labelIds ?? [],
  }
}

async function gmailFetch(token: string, cursor: string | null): Promise<FetchResult> {
  let ids: string[] = []
  let newCursor: string | null = null

  if (cursor) {
    let pageToken = ''
    let expired = false
    do {
      const q = new URLSearchParams({
        startHistoryId: cursor,
        historyTypes: 'messageAdded',
        labelId: 'INBOX',
        maxResults: '100',
      })
      if (pageToken) q.set('pageToken', pageToken)
      const res = await getJson(`${GMAIL}/history?${q}`, token)
      if (res.status === 404) {
        expired = true // historyId demasiado antiguo: resincronización inicial
        break
      }
      if (!res.ok) throw new HttpError(502, `Gmail respondió ${res.status}`)
      const d = await res.json()
      for (const h of d.history ?? []) for (const a of h.messagesAdded ?? []) ids.push(a.message.id)
      newCursor = d.historyId ?? newCursor
      pageToken = d.nextPageToken ?? ''
    } while (pageToken && ids.length < MAX_MESSAGES_PER_SYNC * 2)
    if (!expired) {
      ids = [...new Set(ids)].slice(-MAX_MESSAGES_PER_SYNC)
      const items = (await Promise.all(ids.map((id) => gmailMessage(token, id)))).filter(
        (m): m is MailItem => m !== null,
      )
      return { items, cursor: newCursor ?? cursor }
    }
  }

  // Sincronización inicial: cursor ANTES de listar para no perder correos intermedios.
  const prof = await getJson(`${GMAIL}/profile`, token)
  if (!prof.ok) throw new HttpError(502, `Gmail respondió ${prof.status}`)
  newCursor = String((await prof.json()).historyId)
  const q = new URLSearchParams({
    q: `in:inbox newer_than:${FIRST_SYNC_DAYS}d -category:promotions -category:social -category:forums`,
    maxResults: String(MAX_MESSAGES_PER_SYNC),
  })
  const res = await getJson(`${GMAIL}/messages?${q}`, token)
  if (!res.ok) throw new HttpError(502, `Gmail respondió ${res.status}`)
  ids = ((await res.json()).messages ?? []).map((m: { id: string }) => m.id)
  const items = (await Promise.all(ids.map((id) => gmailMessage(token, id)))).filter(
    (m): m is MailItem => m !== null,
  )
  return { items, cursor: newCursor }
}

// ---------------------------------------------------------------- Outlook
const GRAPH_SELECT =
  'subject,from,receivedDateTime,bodyPreview,body,webLink,conversationId,inferenceClassification'

interface GraphMessage {
  id: string
  '@removed'?: unknown
  subject?: string
  from?: { emailAddress?: { name?: string; address?: string } }
  receivedDateTime?: string
  bodyPreview?: string
  body?: { content?: string }
  webLink?: string
  conversationId?: string
  inferenceClassification?: string
}

async function outlookFetch(token: string, cursor: string | null): Promise<FetchResult> {
  const since = new Date(Date.now() - FIRST_SYNC_DAYS * 86_400_000).toISOString()
  let url: string | null =
    cursor ??
    `https://graph.microsoft.com/v1.0/me/mailFolders('inbox')/messages/delta?$select=${GRAPH_SELECT}` +
      `&$filter=receivedDateTime+ge+${since}`
  const headers = { Prefer: 'outlook.body-content-type="text", odata.maxpagesize=25' }
  const items: MailItem[] = []
  let deltaLink: string | null = null

  for (let page = 0; url && page < 10; page++) {
    const res = await getJson(url, token, headers)
    if (res.status === 410) return outlookFetch(token, null) // deltaLink caducado
    if (!res.ok) throw new HttpError(502, `Microsoft Graph respondió ${res.status}`)
    const d = await res.json()
    for (const m of (d.value ?? []) as GraphMessage[]) {
      if (m['@removed'] || !m.receivedDateTime) continue
      items.push({
        providerMessageId: m.id,
        threadId: m.conversationId ?? null,
        fromName: m.from?.emailAddress?.name ?? null,
        fromAddress: m.from?.emailAddress?.address?.toLowerCase() ?? null,
        subject: m.subject ?? null,
        snippet: m.bodyPreview ? truncate(m.bodyPreview, SNIPPET_MAX) : null,
        receivedAt: new Date(m.receivedDateTime).toISOString(),
        webLink: m.webLink ?? null,
        bodyText: truncate(stripQuoted(m.body?.content ?? ''), BODY_MAX),
        // "Otros" de la bandeja Prioritarios se trata como categoría a ignorar
        labels: m.inferenceClassification === 'other' ? ['CATEGORY_PROMOTIONS'] : [],
      })
    }
    url = d['@odata.nextLink'] ?? null
    deltaLink = d['@odata.deltaLink'] ?? deltaLink
  }
  // La API delta también devuelve cambios (leído/no leído): la BD deduplica por id.
  items.sort((a, b) => a.receivedAt.localeCompare(b.receivedAt))
  // Sin deltaLink (más de 10 páginas): se guarda el nextLink para continuar en la próxima.
  return { items: items.slice(-MAX_MESSAGES_PER_SYNC), cursor: deltaLink ?? url ?? cursor }
}

async function outlookMessage(token: string, id: string): Promise<MailItem | null> {
  const res = await getJson(
    `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(id)}?$select=${GRAPH_SELECT}`,
    token,
    { Prefer: 'outlook.body-content-type="text"' },
  )
  if (!res.ok) return null
  const m = (await res.json()) as GraphMessage
  return {
    providerMessageId: m.id,
    threadId: m.conversationId ?? null,
    fromName: m.from?.emailAddress?.name ?? null,
    fromAddress: m.from?.emailAddress?.address?.toLowerCase() ?? null,
    subject: m.subject ?? null,
    snippet: m.bodyPreview ? truncate(m.bodyPreview, SNIPPET_MAX) : null,
    receivedAt: new Date(m.receivedDateTime ?? Date.now()).toISOString(),
    webLink: m.webLink ?? null,
    bodyText: truncate(stripQuoted(m.body?.content ?? ''), BODY_MAX),
    labels: [],
  }
}

/** Relee un mensaje concreto (para reanalizar correos pendientes: el cuerpo no se guarda). */
export const fetchMessage = (provider: Provider, token: string, id: string) =>
  provider === 'gmail' ? gmailMessage(token, id) : outlookMessage(token, id)

export const fetchNewMail = (provider: Provider, token: string, cursor: string | null) =>
  provider === 'gmail' ? gmailFetch(token, cursor) : outlookFetch(token, cursor)
