import { describe, expect, it, vi } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import { qk } from '@/lib/query'
import type { AiSuggestion, Task } from '@/lib/supabase/types'
import { applyChange } from './apply-change'

const fetched = { id: 's2', status: 'pending', email: { id: 'm1', subject: 'Hola' } } as AiSuggestion
vi.mock('@/features/ai-inbox', () => ({ fetchSuggestion: vi.fn(async () => fetched) }))

describe('applyChange (Realtime → caché)', () => {
  it('parchea la lista de la tabla sin refetch', () => {
    const qc = new QueryClient()
    qc.setQueryData<Task[]>(qk.tasks, [{ id: 't1', title: 'A', updated_at: '2026-01-01T00:00:00Z' } as Task])
    applyChange(qc, {
      table: 'tasks',
      eventType: 'UPDATE',
      new: { id: 't1', title: 'B', updated_at: '2026-01-01T00:00:05Z' },
      old: {},
    })
    expect(qc.getQueryData<Task[]>(qk.tasks)?.[0].title).toBe('B')
  })

  it('conserva el correo ya cargado al actualizar una sugerencia', () => {
    const qc = new QueryClient()
    const email = { id: 'm0', subject: 'Original' } as AiSuggestion['email']
    qc.setQueryData<AiSuggestion[]>(qk.suggestions, [{ id: 's1', status: 'pending', email } as AiSuggestion])
    applyChange(qc, {
      table: 'ai_suggestions',
      eventType: 'UPDATE',
      new: { id: 's1', status: 'dismissed' },
      old: {},
    })
    const s = qc.getQueryData<AiSuggestion[]>(qk.suggestions)?.[0]
    expect(s?.status).toBe('dismissed')
    expect(s?.email).toBe(email)
  })

  it('una sugerencia nueva se lee con su correo', async () => {
    const qc = new QueryClient()
    qc.setQueryData<AiSuggestion[]>(qk.suggestions, [])
    applyChange(qc, { table: 'ai_suggestions', eventType: 'INSERT', new: { id: 's2' }, old: {} })
    await vi.waitFor(() => expect(qc.getQueryData<AiSuggestion[]>(qk.suggestions)).toEqual([fetched]))
  })

  it('elimina filas borradas físicamente', () => {
    const qc = new QueryClient()
    qc.setQueryData<Task[]>(qk.tasks, [{ id: 't1' } as Task, { id: 't2' } as Task])
    applyChange(qc, { table: 'tasks', eventType: 'DELETE', new: {}, old: { id: 't1' } })
    expect(qc.getQueryData<Task[]>(qk.tasks)?.map((t) => t.id)).toEqual(['t2'])
  })
})
