import { clone, db, latency, maybeFail, serverNow } from '@/mocks/db'
import type { Milestone, MonthlyGoal } from '@/lib/supabase/types'

export async function listGoals(): Promise<MonthlyGoal[]> {
  await latency()
  return clone(db.goals.filter((g) => !g.deleted_at))
}
export async function insertGoal(goal: MonthlyGoal): Promise<MonthlyGoal> {
  await latency()
  maybeFail()
  db.goals.push({ ...goal, updated_at: serverNow() })
  return clone(goal)
}
export async function listMilestones(): Promise<Milestone[]> {
  await latency()
  return clone(db.milestones.filter((m) => !m.deleted_at))
}
export async function updateMilestone(id: string, patch: Partial<Milestone>): Promise<Milestone> {
  await latency()
  maybeFail()
  const row = db.milestones.find((m) => m.id === id)!
  Object.assign(row, patch, { updated_at: serverNow() })
  return clone(row)
}
