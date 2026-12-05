import { useDraggable } from '@dnd-kit/core'
import { GripVertical } from 'lucide-react'
import { useTasks, tasksForDay, isDone } from '@/features/tasks'
import { useProjectMap } from '@/features/settings'
import { categoryClasses } from '@/lib/ui/colors'
import { formatDuration } from '@/lib/time'
import { cn } from '@/lib/utils'
import type { DragData } from '@/lib/dnd'
import type { Task } from '@/lib/supabase/types'
import { useCalendarData } from '../hooks/useCalendarData'

/** Móvil: tareas del día sin hora, arrastrables a la rejilla con pulsación larga. */
export function UnscheduledTray({ day }: { day: string }) {
  const { data: tasks = [] } = useTasks()
  const { scheduledByTask } = useCalendarData()
  const pending = tasksForDay(tasks, day).filter((t) => !isDone(t) && !scheduledByTask.has(t.id))
  if (!pending.length) return null
  return (
    <div className="border-border border-b px-3 py-2">
      <p className="text-micro text-muted-foreground mb-1.5 font-medium tracking-wide uppercase">
        Sin hora · mantén pulsado y arrastra
      </p>
      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
        {pending.map((t) => (
          <Chip key={t.id} task={t} />
        ))}
      </div>
    </div>
  )
}

function Chip({ task }: { task: Task }) {
  const projects = useProjectMap()
  const p = task.project_id ? projects.get(task.project_id) : undefined
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `chip:${task.id}`,
    data: { type: 'task', task } satisfies DragData,
  })
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        'border-border bg-surface-raised text-small flex h-10 shrink-0 touch-none items-center gap-1.5 rounded-lg border pr-3 pl-1.5 select-none',
        isDragging && 'opacity-30',
      )}
    >
      <GripVertical className="text-subtle-foreground size-3.5" />
      {p && <span className={cn('size-1.5 rounded-full', categoryClasses[p.color].dot)} />}
      <span className="max-w-40 truncate">{task.title}</span>
      <span className="text-caption text-muted-foreground tabular">
        {formatDuration(task.estimate_minutes ?? 30)}
      </span>
    </div>
  )
}
