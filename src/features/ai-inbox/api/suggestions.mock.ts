import { clone, db, emit, latency, maybeFail, serverNow } from '@/mocks/db'
import { keyAtEnd, bySortKey } from '@/lib/ordering'
import type { AiSuggestion, Task } from '@/lib/supabase/types'

/** Fase 3: select('*, email:email_messages(*)').eq('status','pending') */
export async function listPendingSuggestions(): Promise<AiSuggestion[]> {
  await latency()
  return clone(
    db.suggestions
      .filter((s) => s.status === 'pending')
      .map((s) => ({ ...s, email: db.emails.find((e) => e.id === s.email_message_id) ?? null })),
  )
}

export async function getSuggestion(id: string): Promise<AiSuggestion | null> {
  await latency()
  const s = db.suggestions.find((x) => x.id === id)
  return s ? clone({ ...s, email: db.emails.find((e) => e.id === s.email_message_id) ?? null }) : null
}

/** Espejo de la RPC public.approve_ai_suggestion (atómica en el servidor). */
export async function approveSuggestion(
  id: string,
  taskId: string,
  plannedDate: string | null,
  sortKey?: string,
): Promise<Task> {
  await latency()
  maybeFail()
  const s = db.suggestions.find((x) => x.id === id && x.status === 'pending')
  if (!s) throw new Error('Sugerencia no encontrada o ya decidida')
  const now = serverNow()
  const siblings = db.tasks.filter((t) => t.planned_date === plannedDate && !t.parent_task_id).sort(bySortKey)
  const task: Task = {
    id: taskId,
    title: s.title,
    notes: s.notes,
    status: 'todo',
    priority: s.suggested_priority ?? 0,
    project_id: s.suggested_project_id,
    goal_id: null,
    milestone_id: null,
    parent_task_id: null,
    recurrence_rule: null,
    recurrence_template_id: null,
    occurrence_date: null,
    planned_date: plannedDate,
    due_at: s.suggested_due_at,
    estimate_minutes: s.suggested_estimate_minutes,
    sort_key: sortKey ?? keyAtEnd(siblings.map((t) => t.sort_key)),
    source: 'ai_inbox',
    email_message_id: s.email_message_id,
    completed_at: null,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  }
  db.tasks.push(task)
  Object.assign(s, { status: 'approved', decided_at: now, created_task_id: task.id, updated_at: now })
  emit({ table: 'tasks', eventType: 'INSERT', new: clone(task) })
  emit({ table: 'ai_suggestions', eventType: 'UPDATE', new: clone(s) })
  return clone(task)
}

export async function dismissSuggestion(id: string): Promise<void> {
  await latency()
  maybeFail()
  const s = db.suggestions.find((x) => x.id === id)
  if (!s) return
  Object.assign(s, { status: 'dismissed', decided_at: serverNow(), updated_at: serverNow() })
  emit({ table: 'ai_suggestions', eventType: 'UPDATE', new: clone(s) })
}

/** Espejo de public.undo_ai_suggestion_decision */
export async function undoDecision(id: string): Promise<void> {
  await latency()
  maybeFail()
  const s = db.suggestions.find((x) => x.id === id)
  if (!s) return
  if (s.created_task_id) {
    const t = db.tasks.find((x) => x.id === s.created_task_id)
    if (t) {
      Object.assign(t, { deleted_at: serverNow(), updated_at: serverNow() })
      emit({ table: 'tasks', eventType: 'UPDATE', new: clone(t) })
    }
  }
  Object.assign(s, { status: 'pending', decided_at: null, created_task_id: null, updated_at: serverNow() })
  emit({
    table: 'ai_suggestions',
    eventType: 'UPDATE',
    new: clone({ ...s, email: db.emails.find((e) => e.id === s.email_message_id) ?? null }),
  })
}
