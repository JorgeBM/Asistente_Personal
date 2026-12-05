import { describe, expect, it } from 'vitest'
import { computeDailyLoad, loadLevel } from '.'
import type { CalendarSource, Task, TimeBlock } from '@/lib/supabase/types'

const task = (id: string, day: string | null, est: number, status: Task['status'] = 'todo') =>
  ({ id, planned_date: day, estimate_minutes: est, status, deleted_at: null }) as Task
const block = (id: string, taskId: string | null, h1: number, h2: number, source: string | null = null) =>
  ({
    id,
    task_id: taskId,
    calendar_source_id: source,
    all_day: false,
    deleted_at: null,
    starts_at: new Date(2026, 11, 4, h1).toISOString(),
    ends_at: new Date(2026, 11, 4, h2).toISOString(),
  }) as TimeBlock

describe('loadLevel', () => {
  it('aplica los umbrales 40/75/100 %', () => {
    expect([0, 100, 200, 300, 400].map((m) => loadLevel(m, 360))).toEqual([0, 1, 2, 3, 4])
  })
})

describe('computeDailyLoad', () => {
  it('no cuenta dos veces una tarea con bloque y suma las que no lo tienen', () => {
    const tasks = [
      task('a', '2026-12-04', 60),
      task('b', '2026-12-04', 30),
      task('c', '2026-12-04', 90, 'done'),
    ]
    const blocks = [block('x', 'a', 9, 11)]
    const load = computeDailyLoad(tasks, blocks, [], 360).get('2026-12-04')!
    expect(load.plannedMinutes).toBe(120 + 30)
    expect(load.level).toBe(2)
  })
  it('ignora calendarios desactivados o que no cuentan para la carga', () => {
    const sources = [
      { id: 's1', is_enabled: false, counts_toward_load: true },
      { id: 's2', is_enabled: true, counts_toward_load: false },
    ] as CalendarSource[]
    const blocks = [block('x', null, 9, 10, 's1'), block('y', null, 10, 12, 's2')]
    expect(computeDailyLoad([], blocks, sources, 360).size).toBe(0)
  })
})
