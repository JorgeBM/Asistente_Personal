import type { Milestone, MonthlyGoal } from '@/lib/supabase/types'

/** Progreso: proporción de hitos completados si los hay; si no, el valor manual. */
export function goalProgress(goal: MonthlyGoal, milestones: Milestone[]): number {
  const own = milestones.filter((m) => m.goal_id === goal.id)
  if (!own.length) return goal.progress
  return Math.round((own.filter((m) => m.completed_at).length / own.length) * 100)
}
