import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls: { table: string; kind: string; payload: unknown; id?: string }[] = []
let failWith: { message: string; code?: string } | null = null

vi.mock('./client', () => ({
  sb: () => ({
    from: (table: string) => ({
      insert: async (payload: unknown) => {
        if (failWith) return { error: failWith }
        calls.push({ table, kind: 'insert', payload })
        return { error: null }
      },
      update: (payload: unknown) => ({
        eq: async (_c: string, id: string) => {
          if (failWith) return { error: failWith }
          calls.push({ table, kind: 'update', payload, id })
          return { error: null }
        },
      }),
    }),
  }),
}))

const { enqueue, flushOutbox, isOfflineError, startOutbox, useOutbox, writeOrQueue } = await import('./outbox')

beforeEach(() => {
  calls.length = 0
  failWith = null
  localStorage.clear()
})

describe('outbox', () => {
  it('reconoce errores de red', () => {
    expect(isOfflineError(new Error('Failed to fetch'))).toBe(true)
    expect(isOfflineError(new Error('Sin conexión con el servidor'))).toBe(true)
    expect(isOfflineError(new Error('duplicate key'))).toBe(false)
  })

  it('fusiona updates seguidos de la misma fila y los vuelca en orden', async () => {
    failWith = { message: 'Failed to fetch' }
    const stop = startOutbox('u1')
    enqueue({ table: 'tasks', kind: 'insert', rowId: 't1', payload: { id: 't1', title: 'A' } })
    enqueue({ table: 'tasks', kind: 'update', rowId: 't1', payload: { title: 'B' } })
    enqueue({ table: 'tasks', kind: 'update', rowId: 't1', payload: { status: 'done' } })
    expect(useOutbox.getState().pending).toBe(1)
    failWith = null
    await flushOutbox()
    expect(calls).toEqual([
      { table: 'tasks', kind: 'insert', payload: { id: 't1', title: 'B', status: 'done' } },
    ])
    expect(useOutbox.getState().pending).toBe(0)
    stop()
  })

  it('conserva la cola si sigue sin red', async () => {
    const stop = startOutbox('u2')
    enqueue({ table: 'tasks', kind: 'update', rowId: 't1', payload: { title: 'X' } })
    failWith = { message: 'Failed to fetch' }
    await flushOutbox()
    expect(useOutbox.getState().pending).toBe(1)
    expect(localStorage.getItem('tempo-outbox-v1:u2')).toContain('"X"')
    stop()
  })

  it('writeOrQueue encola sin red y devuelve la fila local', async () => {
    const stop = startOutbox('u3')
    const row = { id: 't9', title: 'Local' }
    const res = await writeOrQueue({
      op: { table: 'tasks', kind: 'insert', rowId: 't9', payload: row },
      exec: async () => {
        throw new Error('Failed to fetch')
      },
      offlineRow: () => row,
    })
    expect(res).toBe(row)
    expect(useOutbox.getState().pending).toBe(1)
    stop()
  })

  it('writeOrQueue propaga errores que no son de red', async () => {
    const stop = startOutbox('u4')
    await expect(
      writeOrQueue({
        op: { table: 'tasks', kind: 'update', rowId: 'x', payload: {} },
        exec: async () => {
          throw new Error('No tienes permiso para este cambio')
        },
        offlineRow: () => ({ id: 'x' }),
      }),
    ).rejects.toThrow('permiso')
    stop()
  })
})
