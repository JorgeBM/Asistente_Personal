import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { keyAtEnd, bySortKey } from '@/lib/ordering'
import { qk, upsertRow, useOptimisticMutation } from '@/lib/query'
import { addDays } from 'date-fns'
import { fromDateString, toDateString } from '@/lib/time'
import type { Task } from '@/lib/supabase/types'
import { insertTask, listTasks, updateTask } from '../api/tasks'
import { isTemplate } from '../model/recurrence'
import { describeRecurrence, newTask, togglePatch } from '../model/task'

/** Tareas visibles: las plantillas de repetición quedan fuera (ver `useRecurringTemplates`). */
export function useTasks() {
  return useQuery({ queryKey: qk.tasks, queryFn: listTasks, select: (ts) => ts.filter((t) => !isTemplate(t)) })
}

/** Plantillas de las series repetidas (tareas con `recurrence_rule`). */
export function useRecurringTemplates() {
  return useQuery({
    queryKey: qk.tasks,
    queryFn: listTasks,
    select: (ts) => ts.filter((t) => isTemplate(t) && !t.deleted_at),
  })
}

const patchInList = (list: Task[] | undefined, id: string, patch: Partial<Task>) =>
  (list ?? []).map((t) => (t.id === id ? { ...t, ...patch } : t))

export function useUpdateTask() {
  return useOptimisticMutation<{ id: string; patch: Partial<Task> }, Task, Task[]>({
    queryKey: qk.tasks,
    mutationFn: ({ id, patch }) => updateTask(id, patch),
    offlineQueue: true,
    apply: (list, { id, patch }) => patchInList(list, id, patch),
    reconcile: (list, row) => upsertRow(list, row),
  })
}

export function useCreateTask() {
  return useOptimisticMutation<Task, Task, Task[]>({
    queryKey: qk.tasks,
    mutationFn: insertTask,
    offlineQueue: true,
    apply: (list, task) => [...(list ?? []), task],
    reconcile: (list, row) => upsertRow(list, row),
    errorMessage: 'No se pudo crear la tarea',
  })
}

/** Acciones de alto nivel usadas por las vistas. */
export function useTaskActions() {
  const { data: tasks = [] } = useTasks()
  const update = useUpdateTask()
  const create = useCreateTask()

  const keysForDay = (day: string | null) =>
    tasks
      .filter((t) => t.planned_date === day && !t.parent_task_id && !t.deleted_at)
      .sort(bySortKey)
      .map((t) => t.sort_key)

  return {
    toggle: (t: Task) => update.mutate({ id: t.id, patch: togglePatch(t) }),
    update: (id: string, patch: Partial<Task>) => update.mutate({ id, patch }),
    create: (title: string, opts: Partial<Task> = {}) => {
      const day = opts.planned_date ?? null
      const task = newTask({ title, sort_key: keyAtEnd(keysForDay(day)), ...opts })
      create.mutate(task)
      if (task.recurrence_rule) {
        toast(`Serie creada · ${describeRecurrence(task.recurrence_rule)}`, {
          description: 'Cada ocurrencia aparecerá en su día.',
          action: {
            label: 'Deshacer',
            onClick: () => update.mutate({ id: task.id, patch: { deleted_at: new Date().toISOString() } }),
          },
        })
      }
      return task
    },
    moveToDay: (t: Task, day: string | null) =>
      update.mutate({ id: t.id, patch: { planned_date: day, sort_key: keyAtEnd(keysForDay(day)) } }),
    moveToTomorrow: (t: Task) => {
      const base = t.planned_date ? fromDateString(t.planned_date) : new Date()
      const tomorrow = toDateString(addDays(base < new Date() ? new Date() : base, 1))
      update.mutate({ id: t.id, patch: { planned_date: tomorrow, sort_key: keyAtEnd(keysForDay(tomorrow)) } })
      toast('Movida a mañana', {
        action: {
          label: 'Deshacer',
          onClick: () =>
            update.mutate({ id: t.id, patch: { planned_date: t.planned_date, sort_key: t.sort_key } }),
        },
      })
    },
    remove: (t: Task) => {
      update.mutate({ id: t.id, patch: { deleted_at: new Date().toISOString() } })
      toast('Tarea eliminada', {
        action: {
          label: 'Deshacer',
          onClick: () => update.mutate({ id: t.id, patch: { deleted_at: null } }),
        },
      })
    },
    setSortKey: (id: string, sort_key: string) => update.mutate({ id, patch: { sort_key } }),
    setPriority: (t: Task, priority: Task['priority']) => update.mutate({ id: t.id, patch: { priority } }),
  }
}
