import { motion } from 'framer-motion'
import { Flag, ListChecks } from 'lucide-react'
import { TaskCheckbox } from '@/components/common/TaskCheckbox'
import { categoryClasses } from '@/lib/ui/colors'
import { fmt, fromDateString } from '@/lib/time'
import { cn } from '@/lib/utils'
import { fadeSlide } from '@/lib/motion'
import type { Milestone, MonthlyGoal, Project } from '@/lib/supabase/types'

export function GoalCard({
  goal,
  project,
  progress,
  milestones,
  linkedTasks,
  onToggleMilestone,
}: {
  goal: MonthlyGoal
  project?: Project
  progress: number
  milestones: Milestone[]
  linkedTasks: { done: number; total: number }
  onToggleMilestone: (m: Milestone) => void
}) {
  const c = project ? categoryClasses[project.color] : categoryClasses.slate
  const today = new Date().toISOString().slice(0, 10)
  return (
    <motion.article
      variants={fadeSlide}
      initial="initial"
      animate="animate"
      layout
      className="border-border bg-surface-raised shadow-card space-y-3 rounded-xl border p-4"
    >
      <div className="flex items-start gap-3">
        <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', c.dot)} />
        <div className="min-w-0 flex-1">
          <h3 className="text-heading">{goal.title}</h3>
          {goal.description && <p className="text-small text-muted-foreground">{goal.description}</p>}
        </div>
        <span
          className={cn('text-heading tabular', progress >= 100 ? 'text-success' : 'text-muted-foreground')}
        >
          {progress}%
        </span>
      </div>

      <div className="bg-surface-overlay h-1.5 overflow-hidden rounded-full">
        <motion.div
          className={cn('h-full rounded-full', progress >= 100 ? 'bg-success' : c.dot)}
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ type: 'spring', stiffness: 200, damping: 30 }}
        />
      </div>

      {milestones.length > 0 && (
        <ul className="space-y-1">
          {milestones.map((m) => {
            const overdue = !m.completed_at && m.due_date < today
            return (
              <li key={m.id} className="text-small flex items-center gap-2.5 py-0.5">
                <TaskCheckbox checked={!!m.completed_at} onToggle={() => onToggleMilestone(m)} />
                <span
                  className={cn('flex-1 truncate', m.completed_at && 'text-subtle-foreground line-through')}
                >
                  {m.title}
                </span>
                <span
                  className={cn(
                    'text-caption tabular flex items-center gap-1',
                    overdue ? 'text-danger' : 'text-muted-foreground',
                  )}
                >
                  <Flag className="size-3" />
                  {fmt(fromDateString(m.due_date), 'd MMM')}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {linkedTasks.total > 0 && (
        <p className="text-caption text-muted-foreground tabular flex items-center gap-1.5">
          <ListChecks className="size-3.5" />
          {linkedTasks.done}/{linkedTasks.total} tareas vinculadas completadas
        </p>
      )}
    </motion.article>
  )
}
