import { describe, expect, it } from 'vitest'
import { splitSharedText } from './shared-text'

describe('splitSharedText', () => {
  it('usa la primera línea como título', () => {
    expect(splitSharedText('Comprar tiza\nen la papelería')).toEqual({
      title: 'Comprar tiza',
      notes: 'en la papelería',
    })
  })
  it('un enlace suelto pasa a notas', () => {
    expect(splitSharedText('https://ejemplo.es/a')).toEqual({
      title: 'Revisar enlace',
      notes: 'https://ejemplo.es/a',
    })
  })
  it('recorta títulos largos sin perder el texto', () => {
    const r = splitSharedText('x'.repeat(200))
    expect(r.title.length).toBe(118)
    expect(r.notes).toBe('x'.repeat(200))
  })
})
