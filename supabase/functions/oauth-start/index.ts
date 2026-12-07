// Inicia la conexión de una cuenta de correo: devuelve la URL de consentimiento del proveedor.
import { z } from 'npm:zod@4'
import { adminClient, requireUser } from '../_shared/clients.ts'
import { HttpError, json, serve } from '../_shared/http.ts'
import { authorizationUrl } from '../_shared/providers.ts'

const Body = z.object({ provider: z.enum(['gmail', 'outlook']), redirect_to: z.url() })

/** Orígenes de la app a los que se permite volver (evita redirecciones abiertas). */
function allowedOrigins(): string[] {
  return (Deno.env.get('APP_ORIGINS') ?? 'http://localhost:3000,https://jorgebm.github.io')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean)
}

serve('oauth-start', async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'Método no permitido')
  const user = await requireUser(req)
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) throw new HttpError(400, 'Petición no válida', 'bad_request')
  const { provider, redirect_to } = parsed.data
  const target = new URL(redirect_to)
  const origin = target.origin
  const back = `${origin}${target.pathname.replace(/\/+$/, '')}`
  if (!allowedOrigins().includes(origin)) {
    throw new HttpError(400, `Origen no permitido: ${origin}. Añádelo a APP_ORIGINS.`, 'bad_origin')
  }

  const url = authorizationUrl(provider, 'pending') // valida la configuración antes de crear el estado
  const state = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')

  const db = adminClient()
  await db
    .from('oauth_states')
    .delete()
    .lt('created_at', new Date(Date.now() - 15 * 60_000).toISOString())
  const { error } = await db
    .from('oauth_states')
    .insert({ state, user_id: user.id, provider, redirect_to: back })
  if (error) throw new Error(error.message)

  return json({ url: url.replace('state=pending', `state=${state}`) })
})
