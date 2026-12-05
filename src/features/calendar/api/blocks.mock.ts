import { clone, db, emit, latency, maybeFail, serverNow } from '@/mocks/db'
import type { TimeBlock } from '@/lib/supabase/types'

/** Fase 3: select por rango visible (starts_at < to AND ends_at > from) */
export async function listBlocks(): Promise<TimeBlock[]> {
  await latency()
  return clone(db.blocks.filter((b) => !b.deleted_at))
}

export async function insertBlock(block: TimeBlock): Promise<TimeBlock> {
  await latency()
  maybeFail()
  const row = { ...block, updated_at: serverNow() }
  db.blocks.push(row)
  emit({ table: 'time_blocks', eventType: 'INSERT', new: clone(row) })
  return clone(row)
}

export async function updateBlock(id: string, patch: Partial<TimeBlock>): Promise<TimeBlock> {
  await latency()
  maybeFail()
  const row = db.blocks.find((b) => b.id === id)
  if (!row) throw new Error('Bloque no encontrado')
  // Misma regla que la RLS: los eventos importados son de solo lectura
  if (row.source === 'external') throw new Error('Los eventos importados son de solo lectura')
  Object.assign(row, patch, { updated_at: serverNow() })
  emit({ table: 'time_blocks', eventType: 'UPDATE', new: clone(row) })
  return clone(row)
}
