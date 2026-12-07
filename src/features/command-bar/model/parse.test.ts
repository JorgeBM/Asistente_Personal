import { describe, expect, it } from 'vitest'
import { parseTaskInput, resolveSchedule, scheduleOptions } from './parse'

const now = new Date(2026, 11, 4, 9, 0) // viernes 4 dic, 09:00

describe('parseTaskInput', () => {
  it('detecta "mañana" y la estimación', () => {
    expect(parseTaskInput('Llamar a Ana mañana ~15', now)).toEqual({
      title: 'Llamar a Ana',
      plannedDate: '2026-12-05',
      estimateMinutes: 15,
      dayLabel: 'Mañana',
      time: null,
      recurrence: null,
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
      time: null,
    })
  })
})

describe('dictado: horas', () => {
  it('"a las diez y media" y duración hablada', () => {
    expect(parseTaskInput('Llamar a Laura mañana a las diez y media, unos quince minutos', now)).toEqual({
      title: 'Llamar a Laura',
      plannedDate: '2026-12-05',
      estimateMinutes: 15,
      dayLabel: 'Mañana',
      time: '10:30',
      recurrence: null,
    })
  })
  it('"a las 10 de la mañana" no se confunde con el día "mañana"', () => {
    const r = parseTaskInput('Reunión con el decano a las 10 de la mañana', now)
    expect(r.time).toBe('10:00')
    expect(r.plannedDate).toBeNull()
    expect(r.title).toBe('Reunión con el decano')
  })
  it('horas sueltas de tarde sin indicar', () => {
    expect(parseTaskInput('Corregir exámenes a las cinco', now).time).toBe('17:00')
    expect(parseTaskInput('Corregir exámenes a las cinco de la mañana', now).time).toBe('05:00')
    expect(parseTaskInput('Cena a las 9 de la noche', now).time).toBe('21:00')
  })
  it('formatos 10:30, 17h, menos cuarto, una y mediodía', () => {
    expect(parseTaskInput('Tutoría a las 10:30', now).time).toBe('10:30')
    expect(parseTaskInput('Tutoría a las 17h', now).time).toBe('17:00')
    expect(parseTaskInput('Tutoría a las cinco menos cuarto', now).time).toBe('16:45')
    expect(parseTaskInput('Comida a la una y cuarto', now).time).toBe('13:15')
    expect(parseTaskInput('Comer a mediodía', now).time).toBe('12:00')
  })
})

describe('dictado: duraciones', () => {
  it.each([
    ['Preparar clase media hora', 30],
    ['Preparar clase una hora y media', 90],
    ['Preparar clase dos horas', 120],
    ['Preparar clase 45 minutos', 45],
    ['Preparar clase durante veinte minutos', 20],
    ['Preparar clase treinta y cinco minutos', 35],
    ['Preparar clase un cuarto de hora', 15],
    ['Preparar clase tres cuartos de hora', 45],
  ])('%s → %i min', (text, min) => {
    const r = parseTaskInput(text, now)
    expect(r.estimateMinutes).toBe(min)
    expect(r.title).toBe('Preparar clase')
  })
})

describe('dictado: fechas y muletillas', () => {
  it('quita "recuérdame que" y detecta "el 12 de diciembre"', () => {
    const r = parseTaskInput('Recuérdame que entregue las notas el 12 de diciembre', now)
    expect(r.title).toBe('Entregue las notas')
    expect(r.plannedDate).toBe('2026-12-12')
  })
  it('una fecha pasada del año salta al siguiente', () => {
    expect(parseTaskInput('Renovar seguro el 2 de marzo', now).plannedDate).toBe('2027-03-02')
  })
  it('"dentro de tres días" y "la semana que viene"', () => {
    expect(parseTaskInput('Llamar al banco dentro de tres días', now).plannedDate).toBe('2026-12-07')
    expect(parseTaskInput('Planificar la semana que viene', now).plannedDate).toBe('2026-12-07')
  })
  it('"añade una tarea para …" y "por favor"', () => {
    expect(parseTaskInput('Añade una tarea para enviar el acta hoy por favor', now)).toMatchObject({
      title: 'Enviar el acta',
      plannedDate: '2026-12-04',
    })
  })
  it('"por la mañana" no es el día de mañana', () => {
    expect(parseTaskInput('Correr por la mañana', now).plannedDate).toBeNull()
  })
})

describe('resolveSchedule', () => {
  it('con día y hora fija la fecha límite', () => {
    const r = resolveSchedule({ plannedDate: '2026-12-05', time: '10:30' }, now)
    expect(r.plannedDate).toBe('2026-12-05')
    expect(new Date(r.dueAt!).getHours()).toBe(10)
    expect(new Date(r.dueAt!).getMinutes()).toBe(30)
  })
  it('sin día: hoy si la hora no ha pasado, mañana si ya pasó', () => {
    expect(resolveSchedule({ plannedDate: null, time: '18:00' }, now).plannedDate).toBe('2026-12-04')
    expect(resolveSchedule({ plannedDate: null, time: '08:00' }, now).plannedDate).toBe('2026-12-05')
  })
  it('sin hora no hay fecha límite', () => {
    expect(resolveSchedule({ plannedDate: '2026-12-05', time: null }, now)).toEqual({
      plannedDate: '2026-12-05',
      dueAt: null,
    })
  })
})

describe('repetición', () => {
  const now = new Date(2026, 5, 10, 9, 0)
  it('cada lunes y jueves', () => {
    const p = parseTaskInput('Corregir exámenes cada lunes y jueves', now)
    expect(p.recurrence).toBe('FREQ=WEEKLY;BYDAY=MO,TH')
    expect(p.title).toBe('Corregir exámenes')
    expect(p.plannedDate).toBeNull()
  })
  it('todos los días y cada mes', () => {
    expect(parseTaskInput('Tomar la pastilla todos los días', now).recurrence).toBe('FREQ=DAILY')
    expect(parseTaskInput('Pagar el alquiler cada mes', now).recurrence).toBe('FREQ=MONTHLY')
  })
  it('de lunes a viernes', () => {
    expect(parseTaskInput('Revisar el aula virtual de lunes a viernes', now).recurrence).toBe(
      'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
    )
  })
  it('sin repetición no cambia nada', () => {
    expect(parseTaskInput('Llamar a Ana el lunes', now).recurrence).toBeNull()
  })
  it('una serie se crea como plantilla sin día', () => {
    const p = parseTaskInput('Informe cada viernes', now)
    expect(scheduleOptions(p, '2026-06-10', now)).toMatchObject({ planned_date: null, recurrence_rule: 'FREQ=WEEKLY;BYDAY=FR' })
  })
})

