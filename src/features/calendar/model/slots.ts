import { addDays } from 'date-fns'
import { SNAP_MINUTES, fromDateString, minutesOfDay, toDateString } from '@/lib/time'
import type { TimeBlock } from '@/lib/supabase/types'
import { clipToDay } from './layout'

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/**
 * Primer hueco libre de `duration` minutos dentro de la jornada laboral,
 * empezando ahora (redondeado a 15 min) y buscando hasta 7 días.
 */
export function findNextFreeSlot(
  blocks: TimeBlock[],
  duration: number,
  workday: { start: string; end: string },
  now = new Date(),
): { day: string; startMin: number } | null {
  const ws = toMin(workday.start)
  const we = toMin(workday.end)
  for (let i = 0; i < 7; i++) {
    const date = addDays(now, i)
    const day = toDateString(date)
    const busy = blocks
      .filter((b) => !b.deleted_at && !b.all_day)
      .map((b) => clipToDay(b, fromDateString(day)))
      .filter((r): r is { startMin: number; endMin: number } => r !== null)
      .sort((a, b) => a.startMin - b.startMin)
    let cursor = ws
    if (i === 0) cursor = Math.max(ws, Math.ceil(minutesOfDay(now) / SNAP_MINUTES) * SNAP_MINUTES)
    for (const r of busy) {
      if (r.endMin <= cursor) continue
      if (r.startMin - cursor >= duration) break
      cursor = Math.max(cursor, Math.ceil(r.endMin / SNAP_MINUTES) * SNAP_MINUTES)
    }
    if (cursor + duration <= we) return { day, startMin: cursor }
  }
  return null
}
