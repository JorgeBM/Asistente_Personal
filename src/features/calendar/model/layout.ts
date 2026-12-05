import { addDays, differenceInMinutes, max as maxDate, min as minDate, startOfDay } from 'date-fns'
import { MINUTES_PER_DAY, minutesOfDay } from '@/lib/time'
import type { TimeBlock } from '@/lib/supabase/types'

/** Altura de una hora en la rejilla (px). */
export const HOUR_HEIGHT = 56
export const PX_PER_MIN = HOUR_HEIGHT / 60

export interface PositionedBlock {
  block: TimeBlock
  startMin: number
  endMin: number
  /** Columna asignada y número de columnas del grupo solapado */
  col: number
  cols: number
}

/** Recorta un bloque al día dado (eventos que cruzan medianoche). */
export function clipToDay(b: TimeBlock, day: Date): { startMin: number; endMin: number } | null {
  const s = new Date(b.starts_at)
  const e = new Date(b.ends_at)
  const ds = startOfDay(day)
  const de = startOfDay(addDays(day, 1)) // fin exclusivo: medianoche siguiente
  if (e <= ds || s >= de) return null
  const cs = maxDate([s, ds])
  const ce = minDate([e, de])
  const startMin = minutesOfDay(cs)
  const endMin = Math.min(MINUTES_PER_DAY, startMin + Math.max(15, differenceInMinutes(ce, cs)))
  return { startMin, endMin }
}

/**
 * Distribuye bloques solapados en columnas (algoritmo voraz por grupos de solape),
 * como Google/Notion Calendar.
 */
export function layoutDay(blocks: TimeBlock[], day: Date): PositionedBlock[] {
  const items = blocks
    .filter((b) => !b.all_day && !b.deleted_at)
    .map((block) => ({ block, range: clipToDay(block, day) }))
    .filter((x): x is { block: TimeBlock; range: { startMin: number; endMin: number } } => x.range !== null)
    .sort((a, b) => a.range.startMin - b.range.startMin || b.range.endMin - a.range.endMin)

  const out: PositionedBlock[] = []
  let group: PositionedBlock[] = []
  let groupEnd = -1
  const flush = () => {
    const cols = Math.max(1, ...group.map((g) => g.col + 1))
    group.forEach((g) => (g.cols = cols))
    out.push(...group)
    group = []
  }

  for (const { block, range } of items) {
    if (range.startMin >= groupEnd && group.length) flush()
    const used = new Set(group.filter((g) => g.endMin > range.startMin).map((g) => g.col))
    let col = 0
    while (used.has(col)) col++
    group.push({ block, ...range, col, cols: 1 })
    groupEnd = Math.max(groupEnd, range.endMin)
  }
  if (group.length) flush()
  return out
}
