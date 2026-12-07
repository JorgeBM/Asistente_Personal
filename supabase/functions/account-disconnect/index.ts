// Desconecta una cuenta: revoca el token en el proveedor y borra cuenta, secretos y correos.
import { z } from 'npm:zod@4'
import { adminClient, requireUser } from '../_shared/clients.ts'
import { HttpError, json, serve } from '../_shared/http.ts'
import { revokeToken, type Provider } from '../_shared/providers.ts'

const Body = z.object({ account_id: z.uuid() })

serve('account-disconnect', async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'Método no permitido')
  const user = await requireUser(req)
  const body = Body.safeParse(await req.json().catch(() => null))
  if (!body.success) throw new HttpError(400, 'Petición no válida', 'bad_request')

  const db = adminClient()
  const { data: account } = await db
    .from('email_accounts')
    .select('id, provider')
    .eq('id', body.data.account_id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!account) throw new HttpError(404, 'Cuenta no encontrada', 'not_found')

  let revoked = false
  const { data: token } = await db.rpc('get_account_refresh_token', { p_account_id: account.id })
  if (token) revoked = await revokeToken(account.provider as Provider, token as string).catch(() => false)

  const { error } = await db.rpc('delete_account_with_secret', { p_account_id: account.id })
  if (error) throw new Error(error.message)
  return json({ revoked, provider: account.provider })
})
