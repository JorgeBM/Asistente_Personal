import { describe, expect, it } from 'vitest'
import { newTask } from '@/features/tasks'
import { buildBriefing } from './briefing'

const task = (over: Parameters<typeof newTask>[0]) => newTask(over)
const TODAY = '2026-12-07'
const at = (day: string, h: number) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).toISOString()

describe('buildBriefing', () => {
  it('día despejado', () => {
    const b = buildBriefing([], TODAY, undefined, 0)
    expect(b).toMatchObject({ openToday: 0, plannedMinutes: 0, level: 0 })
    expect(b.headline).toContain('despejado')
  })

  it('separa atrasadas, las que vencen hoy y la carga', () => {
    const tasks = [
      task({ title: 'vieja', sort_key: 'a', planned_date: '2026-12-05' }),
      task({ title: 'plazo pasado', sort_key: 'b', due_at: at('2026-12-06', 10) }),
      task({
        title: 'hoy tarde',
        sort_key: 'c',
        planned_date: TODAY,
        due_at: at(TODAY, 18),
        estimate_minutes: 60,
      }),
      task({
        title: 'hoy mañana',
        sort_key: 'd',
        planned_date: TODAY,
        due_at: at(TODAY, 9),
        estimate_minutes: 30,
      }),
      task({ title: 'hecha', sort_key: 'e', planned_date: '2026-12-01', status: 'done' }),
      task({ title: 'futura', sort_key: 'f', planned_date: '2026-12-09' }),
    ]
    const b = buildBriefing(tasks, TODAY, { plannedMinutes: 90, level: 1 }, 2)
    expect(b.overdue.map((t) => t.title)).toEqual(['vieja', 'plazo pasado'])
    expect(b.dueToday.map((t) => t.title)).toEqual(['hoy mañana', 'hoy tarde'])
    expect(b.openToday).toBe(2)
    expect(b.plannedMinutes).toBe(90)
    expect(b.level).toBe(1)
    expect(b.suggestions).toBe(2)
    expect(b.headline).toContain('2 tareas atrasadas')
  })

  it('avisa de sobrecarga antes que de cualquier otra cosa', () => {
    const tasks = [task({ title: 'enorme', sort_key: 'a', planned_date: TODAY, estimate_minutes: 500 })]
    expect(buildBriefing(tasks, TODAY, { plannedMinutes: 500, level: 4 }, 0).headline).toContain(
      'sobrecargado',
    )
  })
})
