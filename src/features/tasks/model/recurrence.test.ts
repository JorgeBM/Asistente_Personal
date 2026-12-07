import { describe, expect, it } from 'vitest'
import type { Task } from '@/lib/supabase/types'
import { missingOccurrences, occurrenceDates } from './recurrence'

describe('occurrenceDates', () => {
  it('semanal con días concretos', () => {
    // 2026-06-08 es lunes
    expect(occurrenceDates('FREQ=WEEKLY;BYDAY=MO,WE', '2026-06-01', '2026-06-08', '2026-06-14')).toEqual([
      '2026-06-08',
      '2026-06-10',
    ])
  })
  it('diaria y sin fechas anteriores al inicio', () => {
    expect(occurrenceDates('FREQ=DAILY', '2026-06-10', '2026-06-08', '2026-06-11')).toEqual([
      '2026-06-10',
      '2026-06-11',
    ])
  })
  it('semanal sin BYDAY usa el día de inicio y mensual el día del mes', () => {
    expect(occurrenceDates('FREQ=WEEKLY', '2026-06-10', '2026-06-10', '2026-06-24')).toEqual([
      '2026-06-10',
      '2026-06-17',
      '2026-06-24',
    ])
    expect(occurrenceDates('FREQ=MONTHLY', '2026-05-15', '2026-06-01', '2026-07-31')).toEqual([
      '2026-06-15',
      '2026-07-15',
    ])
  })
})

describe('missingOccurrences', () => {
  const tpl = { id: 'T', recurrence_rule: 'FREQ=DAILY', created_at: new Date(2026, 5, 10).toISOString() } as Task
  it('no repite las que ya existen', () => {
    const have = { id: 'o', recurrence_template_id: 'T', occurrence_date: '2026-06-10' } as Task
    const miss = missingOccurrences([tpl], [have], '2026-06-10', '2026-06-11')
    expect(miss.map((m) => m.date)).toEqual(['2026-06-11'])
  })
  it('ignora plantillas borradas', () => {
    expect(missingOccurrences([{ ...tpl, deleted_at: 'x' }], [], '2026-06-10', '2026-06-11')).toEqual([])
  })
})
