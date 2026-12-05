// Sincroniza correo: el usuario (botón / pull-to-refresh) o pg_cron (cabecera x-cron-secret).
import { z } from 'npm:zod@4'
import { adminClient, requireUser } from '../_shared/clients.ts'
import { HttpError, json, serve } from '../_shared/http.ts'
import { ACCOUNT_COLUMNS, syncAccount, type Account } from '../_shared/sync.ts'

const Body = z.object({ account_id: z.uuid().optional() }).default({})
const CRON_BATCH = 20

function isCron(req: Request): boolean {
  const secret = Deno.env.get('CRON_SECRET')
  const given = req.headers.get('x-cron-secret')
  return !!secret && !!given && given === secret
}

serve('mail-sync', async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'Método no permitido')
  const db = adminClient()
  let query = db.from('email_accounts').select(ACCOUNT_COLUMNS).eq('status', 'active')

  const body = Body.safeParse(await req.json().catch(() => ({})))
  if (!body.success) throw new HttpError(400, 'Petición no válida', 'bad_request')

  if (isCron(req)) {
    // pg_cron (lote de cuentas) u oauth-callback (una cuenta recién conectada)
    query = query.order('last_synced_at', { ascending: true, nullsFirst: true }).limit(CRON_BATCH)
  } else {
    const user = await requireUser(req)
    query = query.eq('user_id', user.id)
  }
  if (body.data.account_id) query = query.eq('id', body.data.account_id)

  const { data: accounts, error } = await query
  if (error) throw new Error(error.message)

  const results = []
  for (const a of (accounts ?? []) as Account[]) results.push(await syncAccount(db, a))
  return json({ results })
})
