import { sb, unwrap } from '@/lib/supabase/client'
import type { AiSuggestion, Task } from '@/lib/supabase/types'

/** Sugerencia + metadatos mínimos del correo de origen (nunca el cuerpo). */
const WITH_EMAIL =
  '*, email:email_messages(id, account_id, from_name, from_address, subject, snippet, received_at, web_link)'

export async function listPendingSuggestions(): Promise<AiSuggestion[]> {
  return unwrap<AiSuggestion[]>(
    await sb()
      .from('ai_suggestions')
      .select(WITH_EMAIL)
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),
  )
}

/** Para Realtime: los eventos no traen la relación con el correo. */
export async function getSuggestion(id: string): Promise<AiSuggestion | null> {
  return unwrap<AiSuggestion | null>(
    await sb().from('ai_suggestions').select(WITH_EMAIL).eq('id', id).maybeSingle(),
  )
}

/** RPC atómica: crea la tarea (con la id del cliente) y marca la sugerencia como aprobada. */
export async function approveSuggestion(
  id: string,
  taskId: string,
  plannedDate: string | null,
  sortKey?: string,
): Promise<Task> {
  return unwrap<Task>(
    await sb().rpc('approve_ai_suggestion', {
      p_suggestion_id: id,
      p_task_id: taskId,
      ...(plannedDate ? { p_planned_date: plannedDate } : {}),
      ...(sortKey ? { p_sort_key: sortKey } : {}),
    }),
  )
}

export async function dismissSuggestion(id: string): Promise<void> {
  unwrap(await sb().rpc('dismiss_ai_suggestion', { p_suggestion_id: id }))
}

export async function undoDecision(id: string): Promise<void> {
  unwrap(await sb().rpc('undo_ai_suggestion_decision', { p_suggestion_id: id }))
}
