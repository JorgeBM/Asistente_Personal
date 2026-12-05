import { describe, expect, it } from 'vitest'
import { criticalPriorities, newTask, togglePatch } from './task'

const day = '2026-12-04'
const t = (title: string, priority: 0 | 1 | 2 | 3, sort_key: string, extra = {}) =>
  newTask({ title, priority, sort_key, planned_date: day, ...extra })

describe('criticalPriorities', () => {
  it('ordena por prioridad, luego fecha límite y orden manual; ignora completadas y otros días', () => {
    const list = [
      t('baja', 1, 'a0'),
      t('urgente', 3, 'a1'),
      t('alta tarde', 2, 'a2', { due_at: '2026-12-09T10:00:00Z' }),
      t('alta pronto', 2, 'a3', { due_at: '2026-12-05T10:00:00Z' }),
      t('hecha', 3, 'a4', { status: 'done', completed_at: 'x' }),
      t('otro día', 3, 'a5', { planned_date: '2026-12-05' }),
    ]
    expect(criticalPriorities(list, day).map((x) => x.title)).toEqual([
      'urgente',
      'alta pronto',
      'alta tarde',
    ])
  })
})

describe('togglePatch', () => {
  it('mantiene la coherencia status/completed_at', () => {
    const task = t('x', 0, 'a0')
    const done = togglePatch(task)
    expect(done.status).toBe('done')
    expect(done.completed_at).toBeTruthy()
    expect(togglePatch({ ...task, ...done })).toEqual({ status: 'todo', completed_at: null })
  })
})
