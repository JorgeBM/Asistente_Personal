import { describe, expect, it } from 'vitest'
import { parseTaskInput } from './parse'

const now = new Date(2026, 11, 4) // viernes

describe('parseTaskInput', () => {
  it('detecta "mañana" y la estimación', () => {
    expect(parseTaskInput('Llamar a Ana mañana ~15', now)).toEqual({
      title: 'Llamar a Ana',
      plannedDate: '2026-12-05',
      estimateMinutes: 15,
      dayLabel: 'Mañana',
    })
  })
  it('no confunde "pasado mañana" con "mañana"', () => {
    expect(parseTaskInput('Enviar informe pasado mañana', now).plannedDate).toBe('2026-12-06')
  })
  it('detecta el próximo día de la semana', () => {
    const r = parseTaskInput('Revisar contrato el lunes', now)
    expect(r.title).toBe('Revisar contrato')
    expect(r.plannedDate).toBe('2026-12-07')
  })
  it('sin fecha va al backlog', () => {
    expect(parseTaskInput('Idea para la landing', now)).toMatchObject({
      plannedDate: null,
      title: 'Idea para la landing',
    })
  })
})
