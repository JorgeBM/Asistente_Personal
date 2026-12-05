import { createClient, type PostgrestError, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/**
 * Backend activo. 'mock' = datos simulados en memoria (tests, demo publicada sin red);
 * 'supabase' = datos reales. Ver docs/adr/0001-backend-supabase-y-modo-demo.md.
 */
export const backend: 'supabase' | 'mock' =
  import.meta.env.VITE_BACKEND === 'mock' || !url || !key ? 'mock' : 'supabase'

export const supabase: SupabaseClient<Database> | null =
  backend === 'supabase' && url && key
    ? createClient<Database>(url, key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        realtime: { params: { eventsPerSecond: 20 } },
      })
    : null

/** Cliente para las capas `features/*\/api` (falla de forma explícita en modo mock). */
export function sb(): SupabaseClient<Database> {
  if (!supabase) throw new Error('Supabase no está configurado (VITE_SUPABASE_URL / KEY)')
  return supabase
}

/** Traduce errores de PostgREST/RLS a mensajes en español para los toasts. */
export function toError(e: PostgrestError | Error): Error {
  if ('code' in e) {
    if (e.code === '42501') return new Error('No tienes permiso para este cambio')
    if (e.code === 'PGRST116') return new Error('El elemento no existe o es de solo lectura')
    if (e.code === 'P0002') return new Error('La sugerencia ya no está pendiente')
  }
  if (e.message === 'Failed to fetch') return new Error('Sin conexión con el servidor')
  return new Error(e.message)
}

/**
 * Desenvuelve una respuesta de Supabase. El tipado de dominio (`T`) lo garantizan las
 * restricciones CHECK de la BD (colores, prioridades…), más estrictas que los tipos generados.
 */
export function unwrap<T>(res: { data: unknown; error: PostgrestError | null }): T {
  if (res.error) throw toError(res.error)
  return res.data as T
}
