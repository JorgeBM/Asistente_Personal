import { FunctionsHttpError } from '@supabase/supabase-js'
import { sb } from './client'

/**
 * Llama a una Edge Function y devuelve su JSON. Los errores llevan el mensaje en
 * español que devuelve la función ({ error, code }).
 */
export async function invokeFunction<T>(name: string, body: unknown = {}): Promise<T> {
  const { data, error } = await sb().functions.invoke<T>(name, { body: body as Record<string, unknown> })
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = (await error.context.json().catch(() => null)) as { error?: string } | null
      throw new Error(payload?.error ?? 'El servidor no pudo completar la operación')
    }
    throw new Error('Sin conexión con el servidor')
  }
  return data as T
}
