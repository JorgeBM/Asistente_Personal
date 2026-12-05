import { describe, expect, it } from 'vitest'
import { layoutDay } from './layout'
import type { TimeBlock } from '@/lib/supabase/types'

const day = new Date(2026, 11, 4)
const blk = (id: string, sh: number, sm: number, eh: number, em: number): TimeBlock => ({
  id,
  task_id: null,
  title: id,
  starts_at: new Date(2026, 11, 4, sh, sm).toISOString(),
  ends_at: new Date(2026, 11, 4, eh, em).toISOString(),
  all_day: false,
  source: 'manual',
  calendar_source_id: null,
  external_id: null,
  location: null,
  meeting_url: null,
  color: null,
  created_at: '',
  updated_at: '',
  deleted_at: null,
})

describe('layoutDay', () => {
  it('coloca bloques sin solape en una sola columna', () => {
    const r = layoutDay([blk('a', 9, 0, 10, 0), blk('b', 10, 0, 11, 0)], day)
    expect(r.map((p) => [p.col, p.cols])).toEqual([
      [0, 1],
      [0, 1],
    ])
  })
  it('reparte bloques solapados en columnas', () => {
    const r = layoutDay([blk('a', 9, 0, 11, 0), blk('b', 9, 30, 10, 0), blk('c', 10, 0, 10, 30)], day)
    const byId = Object.fromEntries(r.map((p) => [p.block.id, p]))
    expect(byId.a.col).toBe(0)
    expect(byId.b.col).toBe(1)
    expect(byId.c.col).toBe(1) // reutiliza la columna libre
    expect(r.every((p) => p.cols === 2)).toBe(true)
  })
  it('recorta eventos que cruzan medianoche', () => {
    const b = blk('n', 22, 0, 23, 0)
    b.ends_at = new Date(2026, 11, 5, 2, 0).toISOString()
    const [p] = layoutDay([b], day)
    expect(p.startMin).toBe(22 * 60)
    expect(p.endMin).toBe(24 * 60)
  })
})
