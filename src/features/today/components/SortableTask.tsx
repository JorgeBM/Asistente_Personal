import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check } from 'lucide-react'
import { SwipeableRow } from '@/components/common/SwipeableRow'
import { TaskRow, isDone, subtasksOf, useTaskActions } from '@/features/tasks'
import { listItem } from '@/lib/motion'
import { formatTime } from '@/lib/time'
import type { DragData } from '@/lib/dnd'
import type { Project, Task } from '@/lib/supabase/types'

interface Props {
  task: Task
  allTasks: Task[]
  project?: Project
  scheduledAt?: string
  mobile: boolean
  sortable?: boolean
}

/** Tarea de la lista Hoy: ordenable, arrastrable al calendario y deslizable en móvil. */
export function SortableTask({ task, allTasks, project, scheduledAt, mobile, sortable = true }: Props) {
  const actions = useTaskActions()
  const [expanded, setExpanded] = useState(false)
  const subtasks = subtasksOf(allTasks, task.id)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `task:${task.id}`,
    data: { type: 'task', task } satisfies DragData,
    disabled: !sortable,
  })

  const row = (
    <TaskRow
      task={task}
      project={project}
      mobile={mobile}
      scheduledAt={scheduledAt ? formatTime(scheduledAt) : undefined}
      subtaskCount={
        subtasks.length ? { done: subtasks.filter(isDone).length, total: subtasks.length } : undefined
      }
      expanded={expanded}
      onToggleExpand={() => setExpanded((e) => !e)}
      onToggle={() => actions.toggle(task)}
      onTomorrow={() => actions.moveToTomorrow(task)}
      onDelete={() => actions.remove(task)}
      onSetPriority={(p) => actions.setPriority(task, p)}
      showHandle={mobile && sortable}
      handleProps={mobile ? { ...attributes, ...listeners } : undefined}
    />
  )

  return (
    <motion.div variants={listItem} initial="initial" animate="animate" exit="exit">
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Translate.toString(transform), transition }}
        className={isDragging ? 'opacity-30' : undefined}
        // Desktop: toda la fila es arrastrable; móvil: solo el asa (el resto es swipe)
        {...(!mobile && sortable ? { ...attributes, ...listeners } : {})}
      >
        <SwipeableRow
          enabled={mobile}
          right={{
            icon: Check,
            label: isDone(task) ? 'Reabrir' : 'Completar',
            className: 'bg-success/20 text-success',
            onTrigger: () => actions.toggle(task),
          }}
          left={
            isDone(task)
              ? undefined
              : {
                  icon: ArrowRight,
                  label: 'Mañana',
                  className: 'bg-warning/20 text-warning',
                  onTrigger: () => actions.moveToTomorrow(task),
                }
          }
        >
          {row}
        </SwipeableRow>
      </div>
      <AnimatePresence initial={false}>
        {expanded &&
          subtasks.map((s) => (
            <motion.div key={s.id} variants={listItem} initial="initial" animate="animate" exit="exit">
              <TaskRow
                task={s}
                isSubtask
                mobile={mobile}
                onToggle={() => actions.toggle(s)}
                onDelete={() => actions.remove(s)}
              />
            </motion.div>
          ))}
      </AnimatePresence>
    </motion.div>
  )
}
