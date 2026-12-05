// Reanaliza con IA los correos guardados que quedaron pendientes (sin descargar correo nuevo).
import { adminClient, requireUser } from '../_shared/clients.ts'
import { HttpError, json, serve } from '../_shared/http.ts'
import { ACCOUNT_COLUMNS, syncAccount, type Account } from '../_shared/sync.ts'

serve('ai-extract-tasks', async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'Método no permitido')
  const user = await requireUser(req)
  const db = adminClient()
  const { data: accounts, error } = await db
    .from('email_accounts')
    .select(ACCOUNT_COLUMNS)
    .eq('user_id', user.id)
    .eq('status', 'active')
  if (error) throw new Error(error.message)
  const results = []
  for (const a of (accounts ?? []) as Account[]) results.push(await syncAccount(db, a, { fetchNew: false }))
  return json({ results })
})
