// Lógica pura de correo (sin red): parseo de cabeceras y cuerpos, filtros.
// Se prueba con Vitest (supabase/functions/tests/*.test.ts).

/** Correo normalizado. `bodyText` vive solo en memoria: NUNCA se persiste. */
export interface MailItem {
  providerMessageId: string
  threadId: string | null
  fromName: string | null
  fromAddress: string | null
  subject: string | null
  snippet: string | null
  receivedAt: string
  webLink: string | null
  bodyText: string
  labels: string[]
}

export const SNIPPET_MAX = 300
export const BODY_MAX = 6000

/** 'Laura Pérez <laura@x.com>' → { name, address } */
export function parseFrom(raw: string | null | undefined): { name: string | null; address: string | null } {
  if (!raw) return { name: null, address: null }
  const m = raw.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/)
  if (m) return { name: m[1].trim() || null, address: m[2].trim().toLowerCase() }
  const addr = raw.trim().toLowerCase()
  return { name: null, address: addr.includes('@') ? addr : null }
}

export function truncate(text: string, max: number): string {
  const t = text.trim()
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`
}

const ENTITIES: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#\d+|[a-z]+);/gi, (_, e: string) =>
      e.startsWith('#') ? String.fromCharCode(Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? ' '),
    )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim()
}

/** Quita el historial citado de una respuesta ("El lun, ... escribió:", líneas con '>'). */
export function stripQuoted(text: string): string {
  const lines = text.split('\n')
  const out: string[] = []
  for (const line of lines) {
    if (/^(El|On) .{5,120}(escribió|wrote):\s*$/i.test(line.trim())) break
    if (/^-{2,}\s*(Original Message|Mensaje original)/i.test(line.trim())) break
    if (line.trimStart().startsWith('>')) continue
    out.push(line)
  }
  return out.join('\n').trim()
}

function decodeBase64Url(data: string): string {
  const b64 = data.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

export interface GmailPart {
  mimeType?: string
  body?: { data?: string }
  parts?: GmailPart[]
  headers?: { name: string; value: string }[]
}

/** Texto del cuerpo de un mensaje de Gmail (prefiere text/plain). */
export function gmailBodyText(payload: GmailPart | undefined): string {
  if (!payload) return ''
  const find = (p: GmailPart, mime: string): string | null => {
    if (p.mimeType === mime && p.body?.data) return decodeBase64Url(p.body.data)
    for (const c of p.parts ?? []) {
      const r = find(c, mime)
      if (r) return r
    }
    return null
  }
  const plain = find(payload, 'text/plain')
  if (plain) return plain
  const html = find(payload, 'text/html')
  return html ? htmlToText(html) : ''
}

export const header = (p: GmailPart | undefined, name: string) =>
  p?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? null

/** Glob sencillo con '*' (p. ej. '*@newsletter.com'), sin distinguir mayúsculas. */
export function matchesGlob(value: string, pattern: string): boolean {
  const re = pattern
    .trim()
    .toLowerCase()
    .split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*')
  return new RegExp(`^${re}$`).test(value.toLowerCase())
}

/** Avisos de plataformas educativas (Canvas): mensajes de profesores, entregas, anuncios. */
export const isLmsSender = (from: string) => /@([a-z0-9-]+\.)*instructure\.com$/i.test(from)

const SKIP_GMAIL_LABELS = [
  'SPAM',
  'TRASH',
  'SENT',
  'DRAFT',
  'CATEGORY_PROMOTIONS',
  'CATEGORY_SOCIAL',
  'CATEGORY_FORUMS',
]

/** ¿Merece la pena analizar este correo? (filtros del usuario + ruido conocido) */
export function shouldAnalyze(
  item: MailItem,
  prefs: { ignored_senders: string[]; ignored_labels: string[] },
  ownAddress: string,
): boolean {
  const from = item.fromAddress ?? ''
  if (!from || from === ownAddress.toLowerCase()) return false
  if (/^(no-?reply|mailer-daemon|notifications?)@/i.test(from) && !isLmsSender(from)) return false
  if (prefs.ignored_senders.some((p) => matchesGlob(from, p))) return false
  const skip = new Set([...SKIP_GMAIL_LABELS, ...prefs.ignored_labels])
  return !item.labels.some((l) => skip.has(l))
}
