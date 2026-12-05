import { describe, expect, it } from 'vitest'
import { parseOAuthReturn, stripOAuthParams } from './oauth-return'

describe('retorno OAuth', () => {
  it('reconoce una cuenta conectada', () => {
    expect(parseOAuthReturn('?mail_connected=gmail')).toEqual({ kind: 'connected', provider: 'gmail' })
  })
  it('distingue cancelación de fallo', () => {
    expect(parseOAuthReturn('?mail_error=denied')).toEqual({ kind: 'error', reason: 'denied' })
    expect(parseOAuthReturn('?mail_error=otra')).toEqual({ kind: 'error', reason: 'failed' })
  })
  it('ignora proveedores desconocidos y URLs sin parámetros', () => {
    expect(parseOAuthReturn('?mail_connected=yahoo')).toBeNull()
    expect(parseOAuthReturn('')).toBeNull()
  })
  it('limpia solo sus parámetros', () => {
    expect(stripOAuthParams('?mail_connected=gmail')).toBe('')
    expect(stripOAuthParams('?a=1&mail_error=failed')).toBe('?a=1')
  })
})
