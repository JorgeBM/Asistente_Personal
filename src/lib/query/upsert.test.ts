import { describe, expect, it } from 'vitest'
import { NOT_SYNCED } from '@/lib/supabase/types'
import { upsertRow } from '.'

type R = { id: string; v: number; updated_at?: string }

describe('upsertRow (last-write-wins)', () => {
  it('inserta filas nuevas', () => {
    expect(upsertRow<R>([], { id: 'a', v: 1, updated_at: '2026-12-05T10:00:00Z' })).toHaveLength(1)
  })

  it('ignora eventos más antiguos que la versión del servidor en caché', () => {
    const list: R[] = [{ id: 'a', v: 2, updated_at: '2026-12-05T10:00:01.500000+00:00' }]
    expect(upsertRow(list, { id: 'a', v: 1, updated_at: '2026-12-05T10:00:01.200Z' })[0].v).toBe(2)
  })

  it('compara instantes, no cadenas (formatos de Postgres y de JS mezclados)', () => {
    // Como cadena "…+00:00" > "…Z", pero en el tiempo la segunda es posterior
    const list: R[] = [{ id: 'a', v: 1, updated_at: '2026-12-05T10:00:00.900000+00:00' }]
    expect(upsertRow(list, { id: 'a', v: 2, updated_at: '2026-12-05T10:00:01.000Z' })[0].v).toBe(2)
  })

  it('la confirmación del servidor siempre sustituye a una fila optimista sin sincronizar', () => {
    const list: R[] = [{ id: 'a', v: 1, updated_at: NOT_SYNCED }]
    expect(upsertRow(list, { id: 'a', v: 2, updated_at: '2000-01-01T00:00:00Z' })[0].v).toBe(2)
  })
})
