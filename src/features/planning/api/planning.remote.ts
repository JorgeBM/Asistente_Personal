import { sb, unwrap } from '@/lib/supabase/client'
import type { Milestone, MonthlyGoal } from '@/lib/supabase/types'

export async function listGoals(): Promise<MonthlyGoal[]> {
  return unwrap<MonthlyGoal[]>(
    await sb().from('monthly_goals').select('*').is('deleted_at', null).order('sort_key'),
  )
}

export async function insertGoal(goal: MonthlyGoal): Promise<MonthlyGoal> {
  const { created_at: _c, updated_at: _u, ...row } = goal
  return unwrap<MonthlyGoal>(await sb().from('monthly_goals').insert(row).select().single())
}

export async function listMilestones(): Promise<Milestone[]> {
  return unwrap<Milestone[]>(
    await sb().from('milestones').select('*').is('deleted_at', null).order('due_date'),
  )
}

export async function updateMilestone(id: string, patch: Partial<Milestone>): Promise<Milestone> {
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = patch
  return unwrap<Milestone>(await sb().from('milestones').update(rest).eq('id', id).select().single())
}
