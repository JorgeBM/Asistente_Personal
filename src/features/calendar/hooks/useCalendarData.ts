import { useMemo } from 'react'
import { useTasks, isDone } from '@/features/tasks'
import { useCalendarSources, useProjectMap } from '@/features/settings'
import type { CategoryColor, Task, TimeBlock } from '@/lib/supabase/types'
import { useBlocks } from './useBlocks'

export interface ResolvedBlock {
  title: string
  color: CategoryColor
  done: boolean
  calendarName?: string
  task?: Task
}

/** Une bloques con su tarea, proyecto y calendario de origen; oculta calendarios desactivados. */
export function useCalendarData() {
  const { data: blocks = [], isLoading } = useBlocks()
  const { data: tasks = [] } = useTasks()
  const { data: sources = [] } = useCalendarSources()
  const projects = useProjectMap()

  return useMemo(() => {
    const taskMap = new Map(tasks.map((t) => [t.id, t]))
    const sourceMap = new Map(sources.map((s) => [s.id, s]))
    const visible = blocks.filter((b) => {
      if (b.deleted_at) return false
      if (b.task_id) {
        const t = taskMap.get(b.task_id)
        return !!t && !t.deleted_at
      }
      if (b.calendar_source_id) return sourceMap.get(b.calendar_source_id)?.is_enabled ?? true
      return true
    })
    const resolve = (b: TimeBlock): ResolvedBlock => {
      if (b.task_id) {
        const t = taskMap.get(b.task_id)!
        const p = t.project_id ? projects.get(t.project_id) : undefined
        return { title: t.title, color: p?.color ?? 'slate', done: isDone(t), task: t }
      }
      if (b.calendar_source_id) {
        const s = sourceMap.get(b.calendar_source_id)
        return { title: b.title ?? 'Evento', color: s?.color ?? 'slate', done: false, calendarName: s?.name }
      }
      return { title: b.title ?? 'Bloque', color: b.color ?? 'slate', done: false }
    }
    /** Hora de inicio del bloque de cada tarea (para mostrarla en la lista Hoy) */
    const scheduledByTask = new Map<string, string>()
    for (const b of visible) if (b.task_id) scheduledByTask.set(b.task_id, b.starts_at)
    return { blocks: visible, resolve, scheduledByTask, isLoading }
  }, [blocks, tasks, sources, projects, isLoading])
}
