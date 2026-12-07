import { describe, expect, it } from 'vitest'
import type { Task, TimeBlock } from '@/lib/supabase/types'
import { buildReminders, DEFAULT_REMINDERS, reminderId } from './reminders'

const now = new Date(2026, 5, 10, 9, 0)
const on = { ...DEFAULT_REMINDERS, enabled: true, summary: false }
const at = (h: number, m = 0, dayOffset = 0) => new Date(2026, 5, 10 + dayOffset, h, m).toISOString()

const task = (p: Partial<Task>) => ({ id: 't1', title: 'Llamar', status: 'todo', ...p }) as Task
const block = (p: Partial<TimeBlock>) =>
  ({ id: 'b1', title: 'Reunión', all_day: false, task_id: null, ...p }) as TimeBlock

describe('buildReminders', () => {
  it('no hace nada si está desactivado', () => {
    expect(buildReminders([task({ due_at: at(12) })], [], { ...on, enabled: false }, now)).toEqual([])
  })
  it('avisa antes de un evento', () => {
    const [r] = buildReminders([], [block({ starts_at: at(11), ends_at: at(12) })], on, now)
    expect(r.at).toEqual(new Date(2026, 5, 10, 10, 50))
    expect(r.body).toContain('11:00')
  })
  it('avisa antes del plazo de una tarea abierta', () => {
    expect(buildReminders([task({ due_at: at(12) })], [], on, now)).toHaveLength(1)
    expect(buildReminders([task({ due_at: at(12), status: 'done' })], [], on, now)).toHaveLength(0)
  })
  it('ignora lo pasado y lo lejano', () => {
    expect(buildReminders([task({ due_at: at(8) })], [], on, now)).toHaveLength(0)
    expect(buildReminders([task({ due_at: at(12, 0, 10) })], [], on, now)).toHaveLength(0)
  })
  it('ignora eventos de todo el día y bloques de tarea', () => {
    const b = [
      block({ starts_at: at(11), all_day: true }),
      block({ id: 'b2', starts_at: at(11), task_id: 't1' }),
    ]
    expect(buildReminders([], b, on, now)).toHaveLength(0)
  })
  it('programa un resumen diario con el recuento', () => {
    const rs = buildReminders(
      [task({ planned_date: '2026-06-11' })],
      [],
      { ...on, summary: true, summaryTime: '08:30' },
      now,
    )
    const next = rs.find((r) => r.key === 'summary:2026-06-11')
    expect(next?.body).toBe('Hoy tienes 1 tarea y 0 eventos.')
    expect(rs.find((r) => r.key === 'summary:2026-06-10')).toBeUndefined() // 08:30 ya pasó
  })
  it('genera ids estables', () => {
    expect(reminderId('a')).toBe(reminderId('a'))
    expect(reminderId('a')).not.toBe(reminderId('b'))
  })
})
