import { describe, expect, it } from 'vitest'
import { summarizeSync, syncMessage, type SyncResult } from './sync-summary'

const r = (p: Partial<SyncResult>): SyncResult => ({
  account_id: 'a',
  fetched: 0,
  stored: 0,
  analyzed: 0,
  suggestions: 0,
  auto_approved: 0,
  ...p,
})

describe('resumen de sincronización', () => {
  it('suma cuentas y recoge errores', () => {
    const s = summarizeSync([r({ suggestions: 2, auto_approved: 1 }), r({ error: 'Token caducado' })])
    expect(s).toEqual({ suggestions: 2, autoApproved: 1, errors: ['Token caducado'] })
  })
  it('redacta el mensaje', () => {
    expect(syncMessage({ suggestions: 0, autoApproved: 0, errors: [] })).toBe(
      'Sin tareas nuevas en tu correo',
    )
    expect(syncMessage({ suggestions: 1, autoApproved: 0, errors: [] })).toBe('1 sugerencia nueva')
    expect(syncMessage({ suggestions: 3, autoApproved: 1, errors: [] })).toBe(
      '3 sugerencias nuevas (1 aprobadas por tus reglas)',
    )
  })
})
