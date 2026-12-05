import { describe, expect, it } from 'vitest'
import { findNextFreeSlot } from './slots'
import type { TimeBlock } from '@/lib/supabase/types'

const blk = (d: number, h1: number, m1: number, h2: number, m2: number) =>
  ({
    id: `${d}${h1}`,
    all_day: false,
    deleted_at: null,
    starts_at: new Date(2026, 11, d, h1, m1).toISOString(),
    ends_at: new Date(2026, 11, d, h2, m2).toISOString(),
  }) as TimeBlock
const wd = { start: '09:00', end: '18:00' }

describe('findNextFreeSlot', () => {
  it('salta los bloques ocupados', () => {
    const now = new Date(2026, 11, 4, 8, 0)
    const r = findNextFreeSlot([blk(4, 9, 0, 10, 0), blk(4, 10, 0, 10, 40)], 30, wd, now)
    expect(r).toEqual({ day: '2026-12-04', startMin: 10 * 60 + 45 })
  })
  it('usa un hueco intermedio si cabe', () => {
    const now = new Date(2026, 11, 4, 9, 0)
    const r = findNextFreeSlot([blk(4, 9, 0, 10, 0), blk(4, 11, 0, 12, 0)], 60, wd, now)
    expect(r?.startMin).toBe(10 * 60)
  })
  it('pasa al día siguiente fuera de la jornada', () => {
    const now = new Date(2026, 11, 4, 19, 0)
    expect(findNextFreeSlot([], 30, wd, now)).toEqual({ day: '2026-12-05', startMin: 9 * 60 })
  })
})
