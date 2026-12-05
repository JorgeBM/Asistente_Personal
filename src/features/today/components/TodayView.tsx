import { useState } from 'react'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { AnimatePresence, motion } from 'framer-motion'
import { isToday, isTomorrow, isYesterday } from 'date-fns'
import { ChevronDown, ChevronLeft, ChevronRight, Inbox, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/common/EmptyState'
import { TaskRow, backlogTasks, isDone, tasksForDay, useTaskActions, useTasks } from '@/features/tasks'
import { useCalendarData, useDailyLoad } from '@/features/calendar'
import { useProjectMap } from '@/features/settings'
import { useIsMobile } from '@/lib/platform'
import { fmt, formatDuration, fromDateString, toDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'
import { loadClasses, loadLabels } from '@/lib/ui/colors'
import { cn } from '@/lib/utils'
import type { DragData, DropData } from '@/lib/dnd'
import type { Project, Task } from '@/lib/supabase/types'
import { QuickAdd } from './QuickAdd'
import { SortableTask } from './SortableTask'

function dayLabel(d: Date) {
  if (isToday(d)) return 'Hoy'
  if (isTomorrow(d)) return 'Mañana'
  if (isYesterday(d)) return 'Ayer'
  return fmt(d, 'EEEE')
}

/** Lista diaria (panel derecho en Windows, pestaña "Hoy" en Android). */
export function TodayView({
  variant = 'panel',
  intro,
}: {
  /** panel: columna derecha · screen: pantalla completa · embedded: dentro del panel Hoy */
  variant?: 'panel' | 'screen' | 'embedded'
  /** Contenido sobre la lista, dentro del scroll (p. ej. prioridades) */
  intro?: React.ReactNode
}) {
  const mobile = useIsMobile()
  const { selectedDate, setSelectedDate } = useUi()
  const { data: tasks = [], isLoading } = useTasks()
  const projects = useProjectMap()
  const { scheduledByTask } = useCalendarData()
  const { load, capacity } = useDailyLoad()
  const date = fromDateString(selectedDate)

  const dayTasks = tasksForDay(tasks, selectedDate)
  const pending = dayTasks.filter((t) => !isDone(t))
  const done = dayTasks.filter(isDone)
  const dayLoad = load.get(selectedDate)
  const level = dayLoad?.level ?? 0

  const { setNodeRef, isOver } = useDroppable({
    id: `today:${selectedDate}`,
    data: { type: 'today-list', day: selectedDate } satisfies DropData,
  })

  const shift = (n: number) => {
    const d = new Date(date)
    d.setDate(d.getDate() + n)
    setSelectedDate(toDateString(d))
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className={cn('shrink-0 space-y-3 px-4', variant === 'screen' ? 'pt-4 pb-3' : 'pt-3 pb-3')}>
        {variant === 'embedded' ? (
          <div className="flex items-center gap-1">
            <h2 className="text-heading flex-1">
              To-Do {isToday(date) ? 'de hoy' : `· ${fmt(date, 'EEE d MMM')}`}
            </h2>
            <Button
              variant="ghost"
              size={mobile ? 'icon' : 'icon-sm'}
              aria-label="Día anterior"
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="ghost"
              size={mobile ? 'icon' : 'icon-sm'}
              aria-label="Día siguiente"
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <h2
                className={cn(
                  'truncate first-letter:uppercase',
                  variant === 'screen' ? 'text-display' : 'text-title',
                )}
              >
                {dayLabel(date)}
              </h2>
              <p className="text-small text-muted-foreground first-letter:uppercase">
                {fmt(date, "EEEE, d 'de' MMMM")}
              </p>
            </div>
            <Button
              variant="ghost"
              size={mobile ? 'icon' : 'icon-sm'}
              aria-label="Día anterior"
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="ghost"
              size={mobile ? 'icon' : 'icon-sm'}
              aria-label="Día siguiente"
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </Button>
          </div>
        )}
        <div className="space-y-1.5">
          <div className="text-caption text-muted-foreground tabular flex items-center justify-between">
            <span>
              {done.length} de {dayTasks.length} completadas
            </span>
            <span className="flex items-center gap-1.5">
              <span className={cn('size-2 rounded-full', level ? loadClasses[level] : 'bg-border')} />
              {loadLabels[level]} · {formatDuration(dayLoad?.plannedMinutes ?? 0)} /{' '}
              {formatDuration(capacity)}
            </span>
          </div>
          <Progress value={dayTasks.length ? (done.length / dayTasks.length) * 100 : 0} className="h-1" />
        </div>
      </header>

      <div
        ref={setNodeRef}
        className={cn(
          'min-h-0 flex-1 overflow-y-auto px-2 pb-24 transition-colors duration-120',
          isOver && 'bg-primary/4',
        )}
      >
        {intro}
        <QuickAdd day={selectedDate} mobile={mobile} />

        {isLoading ? (
          <div className="space-y-2 px-2 pt-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-9" />
            ))}
          </div>
        ) : dayTasks.length === 0 ? (
          <EmptyState
            icon={Sun}
            title="Día despejado"
            description="Añade una tarea o arrastra algo desde el backlog o la Bandeja de IA."
          />
        ) : (
          <>
            <SortableContext
              items={pending.map((t) => `task:${t.id}`)}
              strategy={verticalListSortingStrategy}
            >
              <AnimatePresence initial={false}>
                {pending.map((t) => (
                  <SortableTask
                    key={t.id}
                    task={t}
                    allTasks={tasks}
                    project={t.project_id ? projects.get(t.project_id) : undefined}
                    scheduledAt={scheduledByTask.get(t.id)}
                    mobile={mobile}
                  />
                ))}
              </AnimatePresence>
            </SortableContext>

            {done.length > 0 && (
              <div className="mt-4">
                <p className="text-micro text-subtle-foreground px-2 pb-1 font-medium tracking-wide uppercase">
                  Completadas
                </p>
                <AnimatePresence initial={false}>
                  {done.map((t) => (
                    <SortableTask
                      key={t.id}
                      task={t}
                      allTasks={tasks}
                      project={t.project_id ? projects.get(t.project_id) : undefined}
                      mobile={mobile}
                      sortable={false}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </>
        )}

        <Backlog tasks={tasks} selectedDate={selectedDate} mobile={mobile} />
      </div>
    </div>
  )
}

/** Atrasadas y sin fecha: plegable, arrastrable al calendario o a la lista. */
function Backlog({ tasks, selectedDate, mobile }: { tasks: Task[]; selectedDate: string; mobile: boolean }) {
  const [open, setOpen] = useState(false)
  const today = toDateString(new Date())
  const items = backlogTasks(tasks, today)
  const projects = useProjectMap()
  if (!items.length) return null
  return (
    <div className="border-border mt-6 border-t pt-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="text-small text-muted-foreground hover:text-foreground flex w-full items-center gap-1.5 rounded-md px-2 py-1.5"
        aria-expanded={open}
      >
        <Inbox className="size-3.5" />
        <span className="flex-1 text-left">Atrasadas y sin fecha</span>
        <span className="tabular">{items.length}</span>
        <ChevronDown className={cn('size-3.5 transition-transform duration-120', open && 'rotate-180')} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            {items.map((t) => (
              <BacklogItem
                key={t.id}
                task={t}
                selectedDate={selectedDate}
                mobile={mobile}
                project={t.project_id ? projects.get(t.project_id) : undefined}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function BacklogItem({
  task,
  selectedDate,
  mobile,
  project,
}: {
  task: Task
  selectedDate: string
  mobile: boolean
  project?: Project
}) {
  const actions = useTaskActions()
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `backlog:${task.id}`,
    data: { type: 'task', task } satisfies DragData,
  })
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn('flex touch-none items-center', isDragging && 'opacity-30')}
    >
      <TaskRow
        task={task}
        project={project}
        mobile={mobile}
        className="flex-1"
        onToggle={() => actions.toggle(task)}
        onDelete={() => actions.remove(task)}
      />
      <Button
        size="xs"
        variant="ghost"
        className="text-muted-foreground mr-1"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => actions.moveToDay(task, selectedDate)}
      >
        {task.planned_date ? 'Pasar aquí' : 'Planificar'}
      </Button>
    </div>
  )
}
