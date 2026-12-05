import { useMemo } from 'react'
import { useTasks } from '@/features/tasks'
import { useCalendarSources, useProfile } from '@/features/settings'
import { computeDailyLoad } from '@/lib/load'
import { useBlocks } from './useBlocks'

export function useDailyLoad() {
  const { data: tasks = [] } = useTasks()
  const { data: blocks = [] } = useBlocks()
  const { data: sources = [] } = useCalendarSources()
  const { data: profile } = useProfile()
  const capacity = profile?.daily_capacity_minutes ?? 360
  const load = useMemo(
    () => computeDailyLoad(tasks, blocks, sources, capacity),
    [tasks, blocks, sources, capacity],
  )
  return { load, capacity }
}
