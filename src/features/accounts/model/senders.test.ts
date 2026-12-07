import { describe, expect, it } from 'vitest'
import { addSender, normalizeSenderPattern } from './senders'

describe('remitentes ignorados', () => {
  it('acepta correos y patrones', () => {
    expect(normalizeSenderPattern(' Boletin@Tienda.com ')).toBe('boletin@tienda.com')
    expect(normalizeSenderPattern('*@tienda.com')).toBe('*@tienda.com')
    expect(normalizeSenderPattern('tienda.com')).toBe('*@tienda.com')
  })
  it('rechaza entradas no válidas', () => {
    for (const bad of ['', 'hola', 'a b@c.com', 'a@b', '@x.com', 'a@b@c.com']) {
      expect(normalizeSenderPattern(bad)).toBeNull()
    }
  })
  it('no duplica', () => {
    expect(addSender(['*@tienda.com'], 'tienda.com')).toEqual(['*@tienda.com'])
    expect(addSender([], 'x')).toBeNull()
  })
})
