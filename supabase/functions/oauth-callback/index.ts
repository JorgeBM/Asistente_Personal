// Retorno del consentimiento OAuth (lo abre el navegador; sin JWT de Supabase).
// Intercambia el código, guarda el refresh token en Vault y vuelve a la app.
import { adminClient } from '../_shared/clients.ts'
import { cronSecret } from '../_shared/cron.ts'
import { env, HttpError, serve } from '../_shared/http.ts'
import { exchangeCode, fetchProfile, providerScopes, type Provider } from '../_shared/providers.ts'

const STATE_TTL_MS = 15 * 60_000

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined

const back = (origin: string, params: Record<string, string>) =>
  new Response(null, { status: 302, headers: { Location: `${origin}/?${new URLSearchParams(params)}` } })

serve('oauth-callback', async (req) => {
  const url = new URL(req.url)
  const state = url.searchParams.get('state')
  if (!state) throw new HttpError(400, 'Falta el estado OAuth')

  const db = adminClient()
  // Un estado solo se puede usar una vez.
  const { data: st } = await db.from('oauth_states').delete().eq('state', state).select().maybeSingle()
  if (!st || Date.now() - Date.parse(st.created_at) > STATE_TTL_MS) {
    throw new HttpError(400, 'El enlace de conexión ha caducado. Vuelve a intentarlo desde Ajustes.')
  }
  const provider = st.provider as Provider
  const origin = st.redirect_to as string

  const providerError = url.searchParams.get('error')
  const code = url.searchParams.get('code')
  if (providerError || !code) {
    return back(origin, { mail_error: providerError === 'access_denied' ? 'denied' : 'failed' })
  }

  try {
    const tokens = await exchangeCode(provider, code)
    const profile = await fetchProfile(provider, tokens.access_token)

    const { data: account, error } = await db
      .from('email_accounts')
      .upsert(
        {
          user_id: st.user_id,
          provider,
          email_address: profile.email,
          display_name: profile.name,
          status: 'active',
          scopes: tokens.scope?.split(' ') ?? providerScopes(provider),
          last_error: null,
        },
        { onConflict: 'user_id,provider,email_address' },
      )
      .select('id')
      .single()
    if (error) throw new Error(error.message)

    if (tokens.refresh_token) {
      const { error: e } = await db.rpc('set_account_refresh_token', {
        p_account_id: account.id,
        p_token: tokens.refresh_token,
      })
      if (e) throw new Error(e.message)
    } else {
      const { data: existing } = await db.rpc('get_account_refresh_token', { p_account_id: account.id })
      if (!existing) throw new Error('El proveedor no devolvió refresh token')
    }

    // Primera sincronización en segundo plano (vía mail-sync): las sugerencias llegan por Realtime.
    const first = cronSecret(db)
      .then((secret) =>
        fetch(`${env('SUPABASE_URL')}/functions/v1/mail-sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-cron-secret': secret },
          body: JSON.stringify({ account_id: account.id }),
        }),
      )
      .catch(() => undefined)
    if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(first)

    return back(origin, { mail_connected: provider })
  } catch (e) {
    console.error('[oauth-callback]', e instanceof Error ? e.message : 'error')
    return back(origin, { mail_error: 'failed' })
  }
})
