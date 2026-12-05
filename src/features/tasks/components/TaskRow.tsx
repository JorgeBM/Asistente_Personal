import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Clock,
  Flag,
  GripVertical,
  Mail,
  Repeat,
  Trash2,
} from 'lucide-react'
import { AiBadge } from '@/components/common/AiBadge'
import { TaskCheckbox } from '@/components/common/TaskCheckbox'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { categoryClasses } from '@/lib/ui/colors'
import { formatDuration } from '@/lib/time'
import { cn } from '@/lib/utils'
import type { Project, Task } from '@/lib/supabase/types'
import { describeRecurrence, isDone } from '../model/task'
import { PriorityMenu, priorityMeta } from './PriorityMenu'
import type { Priority } from '@/lib/supabase/types'

export interface TaskRowProps {
  task: Task
  project?: Project
  subtaskCount?: { done: number; total: number }
  expanded?: boolean
  onToggleExpand?: () => void
  /** Hora programada en el calendario, si tiene bloque */
  scheduledAt?: string
  onToggle?: () => void
  onTomorrow?: () => void
  onDelete?: () => void
  onSetPriority?: (p: Priority) => void
  /** Props del asa de arrastre (dnd-kit) */
  handleProps?: React.HTMLAttributes<HTMLElement>
  showHandle?: boolean
  mobile?: boolean
  isOverlay?: boolean
  isSubtask?: boolean
  className?: string
}

export function TaskRow({
  task,
  project,
  subtaskCount,
  expanded,
  onToggleExpand,
  scheduledAt,
  onToggle,
  onTomorrow,
  onDelete,
  onSetPriority,
  handleProps,
  showHandle,
  mobile,
  isOverlay,
  isSubtask,
  className,
}: TaskRowProps) {
  const done = isDone(task)
  const recurrence = describeRecurrence(task.recurrence_rule)
  const color = project ? categoryClasses[project.color] : null

  return (
    <div
      data-task-id={isOverlay ? undefined : task.id}
      data-status={task.status}
      className={cn(
        'group/row relative flex items-center gap-2.5 rounded-lg px-2 transition-colors duration-120',
        mobile ? 'min-h-12 py-2' : 'min-h-8 py-1.5',
        isSubtask && 'min-h-7 py-1 pl-8',
        !isOverlay && 'hover:bg-surface-overlay/60',
        isOverlay && 'border-border-strong bg-surface-raised shadow-popover border',
        className,
      )}
    >
      {showHandle && (
        <span
          {...handleProps}
          data-no-swipe
          className="text-subtle-foreground -ml-1 flex size-6 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
          aria-label="Arrastrar"
        >
          <GripVertical className="size-4" />
        </span>
      )}

      <TaskCheckbox
        checked={done}
        priority={task.priority}
        onToggle={() => onToggle?.()}
        size={mobile ? 'lg' : 'md'}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={cn(
              'truncate transition-colors duration-200',
              mobile ? 'text-body-mobile' : isSubtask ? 'text-small' : 'text-body',
              done && 'text-subtle-foreground decoration-subtle-foreground/60 line-through',
            )}
          >
            {task.title}
          </span>
          {task.source === 'ai_inbox' && <AiBadge />}
        </div>

        {!isSubtask && (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-caption text-muted-foreground tabular [&>*]:shrink-0 [&>*]:whitespace-nowrap">
            {task.priority > 0 &&
              (() => {
                const pm = priorityMeta(task.priority)
                const badge = (
                  <span className={cn('flex items-center gap-1 font-medium', pm.tone)}>
                    <Flag className="size-3" fill="currentColor" />
                    {pm.label}
                  </span>
                )
                return onSetPriority && !isOverlay ? (
                  <PriorityMenu value={task.priority} onChange={onSetPriority}>
                    <button
                      type="button"
                      className="rounded-sm"
                      aria-label={`Prioridad ${pm.label}. Cambiar`}
                    >
                      {badge}
                    </button>
                  </PriorityMenu>
                ) : (
                  badge
                )
              })()}
            {color && (
              <span className="flex items-center gap-1">
                <span className={cn('size-1.5 shrink-0 rounded-full', color.dot)} />
                {project!.name}
              </span>
            )}
            {scheduledAt && (
              <span className="text-primary flex items-center gap-1">
                <CalendarClock className="size-3" />
                {scheduledAt}
              </span>
            )}
            {task.estimate_minutes && !scheduledAt && (
              <span className="flex items-center gap-1">
                <Clock className="size-3" />
                {formatDuration(task.estimate_minutes)}
              </span>
            )}
            {recurrence && (
              <span className="flex items-center gap-1">
                <Repeat className="size-3" />
                {recurrence}
              </span>
            )}
            {task.email_message_id && <Mail className="size-3" aria-label="Desde un correo" />}
            {subtaskCount && subtaskCount.total > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleExpand?.()
                }}
                onPointerDown={(e) => e.stopPropagation()}
                className="hover:text-foreground flex items-center gap-0.5 rounded-sm"
                aria-expanded={expanded}
              >
                <ChevronRight
                  className={cn('size-3 transition-transform duration-120', expanded && 'rotate-90')}
                />
                {subtaskCount.done}/{subtaskCount.total}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Acciones rápidas en hover (desktop) */}
      {!mobile && !isOverlay && (onTomorrow || onDelete) && (
        <div className="flex items-center opacity-0 transition-opacity duration-120 group-hover/row:opacity-100 focus-within:opacity-100 has-[[data-state=open]]:opacity-100">
          {onSetPriority && !done && (
            <PriorityMenu value={task.priority} onChange={onSetPriority}>
              <button
                type="button"
                aria-label="Cambiar prioridad"
                className="text-muted-foreground hover:bg-surface-overlay hover:text-foreground flex size-6 items-center justify-center rounded-md"
              >
                <Flag className="size-3.5" />
              </button>
            </PriorityMenu>
          )}
          {onTomorrow && !done && (
            <RowAction label="Mover a mañana" onClick={onTomorrow}>
              <ArrowRight className="size-3.5" />
            </RowAction>
          )}
          {onDelete && (
            <RowAction label="Eliminar" onClick={onDelete} danger>
              <Trash2 className="size-3.5" />
            </RowAction>
          )}
        </div>
      )}
    </div>
  )
}

function RowAction({
  label,
  onClick,
  danger,
  children,
}: {
  label: string
  onClick: () => void
  danger?: boolean
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={(e) => {
            e.stopPropagation()
            onClick()
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            'text-muted-foreground hover:bg-surface-overlay hover:text-foreground flex size-6 items-center justify-center rounded-md',
            danger && 'hover:text-danger',
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}
