import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { newTask } from '@/features/tasks'
import { keyAtEnd } from '@/lib/ordering'
import { qk, useOptimisticMutation } from '@/lib/query'
import type { AiSuggestion, Task } from '@/lib/supabase/types'
import * as api from '../api/suggestions'

export function useSuggestions() {
  const q = useQuery({ queryKey: qk.suggestions, queryFn: api.listPendingSuggestions })
  const pending = (q.data ?? [])
    .filter((s) => s.status === 'pending')
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  return { ...q, pending }
}

const setStatus = (l: AiSuggestion[] | undefined, id: string, status: AiSuggestion['status']) =>
  (l ?? []).map((s) => (s.id === id ? { ...s, status } : s))

export function useSuggestionActions() {
  const qc = useQueryClient()

  const approve = useOptimisticMutation<{ s: AiSuggestion; task: Task }, Task, AiSuggestion[]>({
    queryKey: qk.suggestions,
    alsoSnapshot: [qk.tasks],
    mutationFn: ({ s, task }) => api.approveSuggestion(s.id, task.id, task.planned_date, task.sort_key),
    apply: (l, { s, task }) => {
      // La tarea aparece al instante en "Hoy" con la misma id que creará el servidor
      qc.setQueryData<Task[]>(qk.tasks, (ts) => [...(ts ?? []), task])
      return setStatus(l, s.id, 'approved')
    },
    errorMessage: 'No se pudo aprobar la sugerencia',
  })

  const dismiss = useOptimisticMutation<AiSuggestion, void, AiSuggestion[]>({
    queryKey: qk.suggestions,
    mutationFn: (s) => api.dismissSuggestion(s.id),
    apply: (l, s) => setStatus(l, s.id, 'dismissed'),
  })

  const undo = useOptimisticMutation<{ s: AiSuggestion; taskId?: string }, void, AiSuggestion[]>({
    queryKey: qk.suggestions,
    alsoSnapshot: [qk.tasks],
    mutationFn: ({ s }) => api.undoDecision(s.id),
    apply: (l, { s, taskId }) => {
      if (taskId)
        qc.setQueryData<Task[]>(qk.tasks, (ts) =>
          (ts ?? []).map((t) => (t.id === taskId ? { ...t, deleted_at: new Date().toISOString() } : t)),
        )
      return setStatus(l, s.id, 'pending')
    },
  })

  return {
    /**
     * Aprueba y devuelve la promesa con la tarea creada (para encadenar, p. ej. programarla).
     * `silent` evita el toast cuando quien llama muestra el suyo.
     */
    approve: (s: AiSuggestion, day: string | null, silent = false): Promise<Task> => {
      // Al final de la lista del día (fractional indexing), igual que el servidor lo guardará
      const siblings = (qc.getQueryData<Task[]>(qk.tasks) ?? [])
        .filter((t) => t.planned_date === day && !t.parent_task_id && !t.deleted_at)
        .map((t) => t.sort_key)
        .sort()
      const task = newTask({
        id: crypto.randomUUID(),
        title: s.title,
        sort_key: keyAtEnd(siblings),
        planned_date: day,
        priority: s.suggested_priority ?? 0,
        project_id: s.suggested_project_id,
        estimate_minutes: s.suggested_estimate_minutes,
        due_at: s.suggested_due_at,
        source: 'ai_inbox',
        email_message_id: s.email_message_id,
      })
      const done = approve.mutateAsync({ s, task })
      done.catch(() => {}) // el error ya se muestra en un toast y se revierte
      if (!silent)
        toast.success(day ? 'Añadida a tu To-Do de hoy' : 'Añadida al backlog', {
          description: s.title,
          action: { label: 'Deshacer', onClick: () => undo.mutate({ s, taskId: task.id }) },
        })
      return done
    },
    undoApprove: (s: AiSuggestion, taskId: string) => undo.mutate({ s, taskId }),
    dismiss: (s: AiSuggestion) => {
      dismiss.mutate(s)
      toast('Sugerencia descartada', {
        description: s.title,
        action: { label: 'Deshacer', onClick: () => undo.mutate({ s }) },
      })
    },
  }
}
