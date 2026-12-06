import { sb, unwrap } from '@/lib/supabase/client'
import type { TimeBlock } from '@/lib/supabase/types'

/** Sin los campos que solo fija el servidor (defaults y trigger de updated_at). */
const forInsert = ({ created_at: _c, updated_at: _u, ...rest }: TimeBlock) => rest
const forUpdate = ({ id: _id, created_at: _c, updated_at: _u, ...rest }: Partial<TimeBlock>) => rest

export async function listBlocks(): Promise<TimeBlock[]> {
  return unwrap<TimeBlock[]>(
    await sb().from('time_blocks').select('*').is('deleted_at', null).order('starts_at'),
  )
}

export async function insertBlock(block: TimeBlock): Promise<TimeBlock> {
  return unwrap<TimeBlock>(await sb().from('time_blocks').insert(forInsert(block)).select().single())
}

/** La RLS impide tocar eventos importados: el update no devuelve fila (PGRST116). */
export async function updateBlock(id: string, patch: Partial<TimeBlock>): Promise<TimeBlock> {
  return unwrap<TimeBlock>(
    await sb().from('time_blocks').update(forUpdate(patch)).eq('id', id).select().single(),
  )
}
