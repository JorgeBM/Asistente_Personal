import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { env, HttpError } from './http.ts'

let admin: SupabaseClient | null = null

/** Cliente con service_role: salta RLS. Solo para Edge Functions. */
export function adminClient(): SupabaseClient {
  admin ??= createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return admin
}

/** Usuario autenticado a partir del JWT de la petición. */
export async function requireUser(req: Request): Promise<{ id: string }> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) throw new HttpError(401, 'Falta la sesión', 'unauthorized')
  const { data, error } = await adminClient().auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, 'Sesión no válida', 'unauthorized')
  return { id: data.user.id }
}
