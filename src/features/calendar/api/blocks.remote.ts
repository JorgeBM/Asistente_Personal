import { qk, queryClient } from '@/lib/query'
import { sb, unwrap } from '@/lib/supabase/client'
import { writeOrQueue } from '@/lib/supabase/outbox'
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
  return writeOrQueue({
    op: { table: 'time_blocks', kind: 'insert', rowId: block.id, payload: forInsert(block) },
    exec: async () =>
      unwrap<TimeBlock>(await sb().from('time_blocks').insert(forInsert(block)).select().single()),
    offlineRow: () => block,
  })
}

/** La RLS impide tocar eventos importados: el update no devuelve fila (PGRST116). */
export async function updateBlock(id: string, patch: Partial<TimeBlock>): Promise<TimeBlock> {
  return writeOrQueue({
    op: { table: 'time_blocks', kind: 'update', rowId: id, payload: forUpdate(patch) },
    exec: async () =>
      unwrap<TimeBlock>(
        await sb().from('time_blocks').update(forUpdate(patch)).eq('id', id).select().single(),
      ),
    offlineRow: () => {
      const cached = queryClient.getQueryData<TimeBlock[]>(qk.blocks)?.find((b) => b.id === id)
      return cached && { ...cached, ...patch }
    },
  })
}
