// Secreto compartido con pg_cron (generado en Vault por la migración mail_sync_schedule).
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

let cached: string | null = null

export async function cronSecret(db: SupabaseClient): Promise<string> {
  if (cached) return cached
  const { data, error } = await db.rpc('get_cron_secret')
  if (error || typeof data !== 'string' || !data) throw new Error('Secreto de cron no disponible')
  cached = data
  return data
}

/** Compara en tiempo constante la cabecera x-cron-secret con el secreto de Vault. */
export async function isCronRequest(req: Request, db: SupabaseClient): Promise<boolean> {
  const given = req.headers.get('x-cron-secret')
  if (!given) return false
  const secret = await cronSecret(db)
  if (given.length !== secret.length) return false
  let diff = 0
  for (let i = 0; i < secret.length; i++) diff |= given.charCodeAt(i) ^ secret.charCodeAt(i)
  return diff === 0
}
