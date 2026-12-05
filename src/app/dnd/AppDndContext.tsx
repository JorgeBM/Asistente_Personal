import { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  type Active,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type Over,
} from '@dnd-kit/core'
import { CalendarClock } from 'lucide-react'
import { TaskRow, isDone, tasksForDay, useTaskActions, useTasks } from '@/features/tasks'
import { PX_PER_MIN, columnRegistry, useBlockActions } from '@/features/calendar'
import { useProjectMap } from '@/features/settings'
import { collisionDetection, dndAnnouncements, useAppSensors, type DragData, type DropData } from '@/lib/dnd'
import { hapticTick, useIsMobile } from '@/lib/platform'
import { keyForMove } from '@/lib/ordering'
import { MINUTES_PER_DAY, clamp, formatMinutesAsTime, minutesOfDay, snapMinutes } from '@/lib/time'
import { useDragPreview } from '@/lib/ui/store'

const dragData = (a: Active | null) => a?.data.current as DragData | undefined
const dropData = (o: Over | null) => o?.data.current as (DropData | DragData) | undefined

const durationOf = (d: DragData) => (d.type === 'task' ? (d.task.estimate_minutes ?? 30) : d.durationMinutes)

/** Minuto de inicio según la posición real del elemento arrastrado sobre la columna (snap 15 min). */
function startMinuteFor(active: Active, day: string, duration: number): number | null {
  const col = columnRegistry.get(day)
  const rect = active.rect.current.translated
  if (!col || !rect) return null
  const top = rect.top - col.getBoundingClientRect().top
  return clamp(snapMinutes(top / PX_PER_MIN), 0, MINUTES_PER_DAY - duration)
}

/**
 * Contexto único de drag & drop para toda la app: permite arrastrar tareas
 * de la lista "Hoy" a las franjas del calendario (CLAUDE.md §5.6).
 */
export function AppDndContext({ children }: { children: React.ReactNode }) {
  const sensors = useAppSensors()
  const mobile = useIsMobile()
  const { data: tasks = [] } = useTasks()
  const taskActions = useTaskActions()
  const blockActions = useBlockActions()
  const projects = useProjectMap()
  const setPreview = useDragPreview((s) => s.setPreview)
  const preview = useDragPreview((s) => s.preview)
  const [active, setActive] = useState<DragData | null>(null)

  const onDragStart = ({ active }: DragStartEvent) => {
    setActive(dragData(active) ?? null)
    if (mobile) hapticTick()
  }

  const onDragMove = ({ active, over }: DragMoveEvent) => {
    const a = dragData(active)
    const o = dropData(over)
    if (!a || o?.type !== 'calendar-day') return setPreview(null)
    const duration = durationOf(a)
    const startMin = startMinuteFor(active, o.day, duration)
    if (startMin === null) return setPreview(null)
    const title = a.type === 'task' ? a.task.title : a.title
    if (preview?.day !== o.day || preview.startMin !== startMin) {
      if (mobile && preview && preview.startMin !== startMin) hapticTick()
      setPreview({ day: o.day, startMin, duration, title })
    }
  }

  const reset = () => {
    setActive(null)
    setPreview(null)
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const a = dragData(active)
    const o = dropData(over)
    reset()
    if (!a || !o || !over) return

    switch (o.type) {
      case 'calendar-day': {
        const startMin = startMinuteFor(active, o.day, durationOf(a))
        if (startMin === null) return
        if (a.type === 'task') blockActions.scheduleTask(a.task, o.day, startMin)
        else blockActions.moveBlock(a.block, o.day, startMin)
        return
      }
      case 'month-day': {
        if (a.type === 'task') taskActions.moveToDay(a.task, o.day)
        else blockActions.moveBlock(a.block, o.day, minutesOfDay(new Date(a.block.starts_at)))
        return
      }
      case 'today-list': {
        if (a.type === 'block') blockActions.unschedule(a.block)
        else if (a.task.planned_date !== o.day) taskActions.moveToDay(a.task, o.day)
        return
      }
      case 'task': {
        // Soltado sobre otra tarea de la lista → reordenar (o planificar en ese día)
        if (a.type !== 'task' || a.task.id === o.task.id) return
        const day = o.task.planned_date
        if (a.task.planned_date !== day) return taskActions.moveToDay(a.task, day)
        const list = tasksForDay(tasks, day!).filter((t) => !isDone(t))
        const from = list.findIndex((t) => t.id === a.task.id)
        const to = list.findIndex((t) => t.id === o.task.id)
        if (from < 0 || to < 0) return
        taskActions.setSortKey(
          a.task.id,
          keyForMove(
            list.map((t) => t.sort_key),
            from,
            to,
          ),
        )
        return
      }
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={reset}
      accessibility={{ announcements: dndAnnouncements }}
    >
      {children}
      <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }}>
        {active?.type === 'task' && (
          <div className="relative w-[min(340px,85vw)] cursor-grabbing">
            <TaskRow
              task={active.task}
              project={active.task.project_id ? projects.get(active.task.project_id) : undefined}
              mobile={mobile}
              isOverlay
            />
            {preview && (
              <span className="bg-primary text-micro text-primary-foreground tabular shadow-popover absolute -top-3 right-2 flex items-center gap-1 rounded-full px-2 py-0.5 font-medium">
                <CalendarClock className="size-3" />
                {formatMinutesAsTime(preview.startMin)}
              </span>
            )}
          </div>
        )}
        {active?.type === 'block' && (
          <div className="border-primary/60 bg-surface-raised/90 text-caption shadow-popover w-40 rounded-md border px-2 py-1 backdrop-blur">
            <p className="truncate font-medium">{active.title}</p>
            {preview && (
              <p className="text-micro text-primary tabular">{formatMinutesAsTime(preview.startMin)}</p>
            )}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
