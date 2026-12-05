import { useQuery } from '@tanstack/react-query'
import { qk, useOptimisticMutation } from '@/lib/query'
import type { Milestone, MonthlyGoal } from '@/lib/supabase/types'
import * as api from '../api/planning'

export const useGoals = () => useQuery({ queryKey: qk.goals, queryFn: api.listGoals })
export const useMilestones = () => useQuery({ queryKey: qk.milestones, queryFn: api.listMilestones })

export const useToggleMilestone = () =>
  useOptimisticMutation<Milestone, Milestone, Milestone[]>({
    queryKey: qk.milestones,
    mutationFn: (m) =>
      api.updateMilestone(m.id, { completed_at: m.completed_at ? null : new Date().toISOString() }),
    apply: (l, m) =>
      (l ?? []).map((x) =>
        x.id === m.id ? { ...x, completed_at: m.completed_at ? null : new Date().toISOString() } : x,
      ),
  })

export const useCreateGoal = () =>
  useOptimisticMutation<MonthlyGoal, MonthlyGoal, MonthlyGoal[]>({
    queryKey: qk.goals,
    mutationFn: api.insertGoal,
    apply: (l, g) => [...(l ?? []), g],
  })
