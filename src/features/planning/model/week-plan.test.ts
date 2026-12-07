import { describe, expect, it } from 'vitest'
import type { Task } from '@/lib/supabase/types'
import { planWeek, workDays } from './week-plan'

const task = (p: Partial<Task>) =>
  ({ id: 'x', status: 'todo', priority: 0, planned_date: null, due_at: null, sort_key: 'a', estimate_minutes: 60, ...p }) as Task

describe('workDays', () => {
  it('salta fines de semana', () => {
    expect(workDays('2026-06-12', 3)).toEqual(['2026-06-12', '2026-06-15', '2026-06-16']) // viernes
    expect(workDays('2026-06-13', 2)).toEqual(['2026-06-15', '2026-06-16']) // sábado
  })
})

describe('planWeek', () => {
  const today = '2026-06-10' // miércoles

  it('reparte en el día menos cargado', () => {
    const load = new Map([['2026-06-10', 240], ['2026-06-11', 0]])
    const p = planWeek([task({ id: 'a' })], load, 360, today)
    expect(p.assignments[0].day).toBe('2026-06-11')
  })
  it('respeta el plazo', () => {
    const due = new Date(2026, 5, 10, 18).toISOString()
    const load = new Map([['2026-06-10', 300]])
    const p = planWeek([task({ id: 'a', due_at: due })], load, 360, today)
    expect(p.assignments[0].day).toBe('2026-06-10') // aunque pase la capacidad
  })
  it('no coloca lo que no cabe sin plazo', () => {
    const full = new Map(workDays(today).map((d) => [d, 350]))
    const p = planWeek([task({ id: 'a' })], full, 360, today)
    expect(p.unplaced).toEqual(['a'])
    expect(p.assignments).toEqual([])
  })
  it('ordena por prioridad y equilibra', () => {
    const ts = [task({ id: 'low' }), task({ id: 'urg', priority: 3 })]
    const p = planWeek(ts, new Map(), 360, today)
    expect(p.assignments.map((a) => a.taskId)).toEqual(['urg', 'low'])
    expect(p.assignments[0].day).not.toBe(p.assignments[1].day)
  })
  it('ignora tareas con día, hechas o subtareas', () => {
    const ts = [
      task({ id: 'a', planned_date: '2026-06-11' }),
      task({ id: 'b', status: 'done' }),
      task({ id: 'c', parent_task_id: 'a' }),
    ]
    expect(planWeek(ts, new Map(), 360, today).assignments).toEqual([])
  })
})
