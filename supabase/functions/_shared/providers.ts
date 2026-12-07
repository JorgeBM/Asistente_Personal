// OAuth de Gmail (Google) y Outlook (Microsoft Entra ID).
import { env, HttpError } from './http.ts'

export type Provider = 'gmail' | 'outlook'

interface ProviderConfig {
  authUrl: string
  tokenUrl: string
  scopes: string[]
  clientIdVar: string
  clientSecretVar: string
  extraAuthParams: Record<string, string>
}

const CONFIG: Record<Provider, ProviderConfig> = {
  gmail: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopes: [
      'openid',
      'email',
      'profile',
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/calendar.readonly',
    ],
    clientIdVar: 'GOOGLE_CLIENT_ID',
    clientSecretVar: 'GOOGLE_CLIENT_SECRET',
    // offline + consent: garantiza refresh_token también al reconectar
    extraAuthParams: {
      access_type: 'offline',
      prompt: 'select_account consent',
      include_granted_scopes: 'true',
    },
  },
  outlook: {
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scopes: ['openid', 'email', 'profile', 'offline_access', 'User.Read', 'Mail.Read', 'Calendars.Read'],
    clientIdVar: 'MICROSOFT_CLIENT_ID',
    clientSecretVar: 'MICROSOFT_CLIENT_SECRET',
    extraAuthParams: { prompt: 'select_account' },
  },
}

export const isProvider = (v: unknown): v is Provider => v === 'gmail' || v === 'outlook'

/** URL pública de oauth-callback (la que se registra en Google/Microsoft). */
export const callbackUrl = () => `${env('SUPABASE_URL')}/functions/v1/oauth-callback`

export function authorizationUrl(provider: Provider, state: string): string {
  const c = CONFIG[provider]
  const params = new URLSearchParams({
    client_id: env(c.clientIdVar),
    redirect_uri: callbackUrl(),
    response_type: 'code',
    scope: c.scopes.join(' '),
    state,
    ...c.extraAuthParams,
  })
  return `${c.authUrl}?${params}`
}

export interface TokenSet {
  access_token: string
  refresh_token?: string
  expires_in: number
  scope?: string
}

async function tokenRequest(provider: Provider, body: Record<string, string>): Promise<TokenSet> {
  const c = CONFIG[provider]
  const res = await fetch(c.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env(c.clientIdVar),
      client_secret: env(c.clientSecretVar),
      ...body,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // invalid_grant = el usuario revocó el acceso o el token caducó
    const code = data?.error === 'invalid_grant' ? 'needs_reauth' : 'token_error'
    throw new HttpError(400, `El proveedor rechazó el token (${data?.error ?? res.status})`, code)
  }
  return data as TokenSet
}

export const exchangeCode = (provider: Provider, code: string) =>
  tokenRequest(provider, { grant_type: 'authorization_code', code, redirect_uri: callbackUrl() })

export const refreshAccessToken = (provider: Provider, refreshToken: string) =>
  tokenRequest(provider, {
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    ...(provider === 'outlook' ? { scope: CONFIG.outlook.scopes.join(' ') } : {}),
  })

export interface MailProfile {
  email: string
  name: string | null
}

export async function fetchProfile(provider: Provider, accessToken: string): Promise<MailProfile> {
  const headers = { Authorization: `Bearer ${accessToken}` }
  if (provider === 'gmail') {
    const res = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers })
    if (!res.ok) throw new HttpError(502, 'No se pudo leer el perfil de Google')
    const d = await res.json()
    return { email: String(d.email).toLowerCase(), name: d.name ?? null }
  }
  const res = await fetch('https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName,displayName', {
    headers,
  })
  if (!res.ok) throw new HttpError(502, 'No se pudo leer el perfil de Microsoft')
  const d = await res.json()
  return { email: String(d.mail ?? d.userPrincipalName).toLowerCase(), name: d.displayName ?? null }
}

/** Revoca el acceso en el proveedor (Google lo permite; Microsoft no tiene endpoint equivalente). */
export async function revokeToken(provider: Provider, refreshToken: string): Promise<boolean> {
  if (provider !== 'gmail') return false
  const res = await fetch('https://oauth2.googleapis.com/revoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token: refreshToken }),
  })
  return res.ok
}

export const providerScopes = (p: Provider) => CONFIG[p].scopes
