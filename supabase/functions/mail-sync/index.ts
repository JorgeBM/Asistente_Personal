// Sincroniza correo: el usuario (botón / pull-to-refresh) o pg_cron (cabecera x-cron-secret).
// Si la cuenta ya se está sincronizando, se omite (results vacío para ella).
import { z } from 'npm:zod@4'
import { adminClient, requireUser } from '../_shared/clients.ts'
import { HttpError, json, serve } from '../_shared/http.ts'
import { isCronRequest } from '../_shared/cron.ts'
import { syncAccount, type Account } from '../_shared/sync.ts'

const Body = z.object({ account_id: z.uuid().optional() }).default({})
const CRON_BATCH = 20

serve('mail-sync', async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'Método no permitido')
  const db = adminClient()

  const body = Body.safeParse(await req.json().catch(() => ({})))
  if (!body.success) throw new HttpError(400, 'Petición no válida', 'bad_request')

  // pg_cron (lote de cuentas) u oauth-callback (una cuenta recién conectada) vs. el propio usuario.
  const userId = (await isCronRequest(req, db)) ? null : (await requireUser(req)).id

  // Reserva atómica: una cuenta que ya se está sincronizando no se procesa dos veces.
  const { data: accounts, error } = await db.rpc('claim_accounts_for_sync', {
    p_user_id: userId,
    p_account_id: body.data.account_id ?? null,
    p_limit: CRON_BATCH,
  })
  if (error) throw new Error(error.message)

  const results = []
  for (const a of (accounts ?? []) as Account[]) results.push(await syncAccount(db, a))
  return json({ results })
})
