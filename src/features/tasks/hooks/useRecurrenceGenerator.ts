import { useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { addDays } from 'date-fns'
import { keyAtEnd } from '@/lib/ordering'
import { qk, upsertRow } from '@/lib/query'
import { toDateString } from '@/lib/time'
import type { Task } from '@/lib/supabase/types'
import { insertTask, listTasks } from '../api/tasks'
import { missingOccurrences } from '../model/recurrence'
import { newTask } from '../model/task'

const WINDOW_DAYS = 14

/**
 * Crea las ocurrencias de las series repetidas de los próximos 14 días.
 * Inserta directamente (sin toast): si ya existía una borrada a mano, el servidor rechaza
 * el duplicado y no se vuelve a intentar en esta sesión.
 */
export function useRecurrenceGenerator() {
  const qc = useQueryClient()
  const { data: all } = useQuery({ queryKey: qk.tasks, queryFn: listTasks })
  const tried = useRef(new Set<string>())

  useEffect(() => {
    if (!all) return
    const today = new Date()
    const templates = all.filter((t) => t.recurrence_rule)
    if (templates.length === 0) return
    const missing = missingOccurrences(templates, all, toDateString(today), toDateString(addDays(today, WINDOW_DAYS)))
    const keysByDay = new Map<string, string[]>()
    for (const t of all) {
      if (t.planned_date) keysByDay.set(t.planned_date, [...(keysByDay.get(t.planned_date) ?? []), t.sort_key])
    }
    for (const { template, date } of missing) {
      const id = `${template.id}|${date}`
      if (tried.current.has(id)) continue
      tried.current.add(id)
      const keys = (keysByDay.get(date) ?? []).sort()
      const task: Task = newTask({
        title: template.title,
        notes: template.notes,
        priority: template.priority,
        estimate_minutes: template.estimate_minutes,
        project_id: template.project_id,
        goal_id: template.goal_id,
        recurrence_template_id: template.id,
        occurrence_date: date,
        planned_date: date,
        sort_key: keyAtEnd(keys),
      })
      keysByDay.set(date, [...keys, task.sort_key])
      qc.setQueryData<Task[]>(qk.tasks, (l) => upsertRow(l, task))
      insertTask(task).catch(() => qc.setQueryData<Task[]>(qk.tasks, (l) => (l ?? []).filter((t) => t.id !== task.id)))
    }
  }, [all, qc])
}
