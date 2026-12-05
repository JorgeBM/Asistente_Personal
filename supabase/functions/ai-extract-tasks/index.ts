// Reanaliza con IA los correos guardados que quedaron pendientes (sin descargar correo nuevo).
import { adminClient, requireUser } from '../_shared/clients.ts'
import { HttpError, json, serve } from '../_shared/http.ts'
import { syncAccount, type Account } from '../_shared/sync.ts'

serve('ai-extract-tasks', async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'Método no permitido')
  const user = await requireUser(req)
  const db = adminClient()
  const { data: accounts, error } = await db.rpc('claim_accounts_for_sync', { p_user_id: user.id })
  if (error) throw new Error(error.message)
  const results = []
  for (const a of (accounts ?? []) as Account[]) results.push(await syncAccount(db, a, { fetchNew: false }))
  return json({ results })
})
