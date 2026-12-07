import type { MailProvider } from '@/lib/supabase/types'

/** Resultado del retorno de oauth-callback (?mail_connected=gmail | ?mail_error=denied). */
export type OAuthReturn =
  { kind: 'connected'; provider: MailProvider } | { kind: 'error'; reason: 'denied' | 'failed' } | null

const PARAMS = ['mail_connected', 'mail_error'] as const

export function parseOAuthReturn(search: string): OAuthReturn {
  const q = new URLSearchParams(search)
  const connected = q.get('mail_connected')
  if (connected === 'gmail' || connected === 'outlook') return { kind: 'connected', provider: connected }
  const error = q.get('mail_error')
  if (error) return { kind: 'error', reason: error === 'denied' ? 'denied' : 'failed' }
  return null
}

/** La misma query sin los parámetros del retorno OAuth ('' si no queda nada). */
export function stripOAuthParams(search: string): string {
  const q = new URLSearchParams(search)
  for (const p of PARAMS) q.delete(p)
  const s = q.toString()
  return s ? `?${s}` : ''
}

export const providerLabel = (p: MailProvider) => (p === 'gmail' ? 'Gmail' : 'Outlook')
