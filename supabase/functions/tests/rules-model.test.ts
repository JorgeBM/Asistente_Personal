import { describe, expect, it } from 'vitest'
import { extractWithRules, findDeadline, fold, toInfinitive, zonedIso } from '../_shared/rules-model.ts'

// Sábado 5 de diciembre de 2026, 11:00 en Madrid (UTC+1)
const now = new Date('2026-12-05T10:00:00Z')
const tz = 'Europe/Madrid'
const ctx = { now, timezone: tz }
const mail = (bodyText: string, subject = 'Asunto') => ({
  fromName: 'Laura',
  fromAddress: 'laura@cliente.com',
  subject,
  bodyText,
})

describe('fechas', () => {
  it('ISO con zona y cambio de horario', () => {
    expect(zonedIso({ y: 2026, m: 12, d: 10 }, 18, 0, tz)).toBe('2026-12-10T18:00:00+01:00')
    expect(zonedIso({ y: 2026, m: 7, d: 1 }, 9, 30, tz)).toBe('2026-07-01T09:30:00+02:00')
  })
  it('expresiones relativas', () => {
    expect(findDeadline('antes del jueves', now, tz)?.iso).toBe('2026-12-10T18:00:00+01:00')
    expect(findDeadline('manana a las 10', now, tz)?.iso).toBe('2026-12-06T10:00:00+01:00')
    expect(findDeadline('pasado manana', now, tz)?.iso).toBe('2026-12-07T18:00:00+01:00')
    expect(findDeadline('el sabado', now, tz)?.iso).toBe('2026-12-12T18:00:00+01:00')
    expect(findDeadline('el 3 de enero', now, tz)?.iso).toBe('2027-01-03T18:00:00+01:00')
    expect(findDeadline('para el 20/12', now, tz)?.iso).toBe('2026-12-20T18:00:00+01:00')
    expect(findDeadline('a fin de mes', now, tz)?.iso).toBe('2026-12-31T18:00:00+01:00')
    expect(findDeadline('por la manana te llamo', now, tz)).toBeNull()
    expect(findDeadline('sin fecha', now, tz)).toBeNull()
  })
})

describe('verbos', () => {
  it('convierte a infinitivo', () => {
    expect(toInfinitive('enviármelo')).toBe('enviar')
    expect(toInfinitive('envíame')).toBe('enviar')
    expect(toInfinitive('envíes')).toBe('enviar')
    expect(toInfinitive('revisa')).toBe('revisar')
    expect(toInfinitive('send')).toBe('enviar')
    expect(toInfinitive('presupuesto')).toBeNull()
  })
  it('fold conserva la longitud', () => {
    expect(fold('Mañana Envíes').length).toBe('Mañana Envíes'.length)
  })
})

describe('extractWithRules', () => {
  it('pregunta con plazo', () => {
    const [t] = extractWithRules(
      mail('Hola Jorge,\n¿Me puedes enviar el presupuesto antes del jueves?\nGracias'),
      ctx,
    )
    expect(t).toMatchObject({
      title: 'Enviar el presupuesto',
      suggested_due_at: '2026-12-10T18:00:00+01:00',
      suggested_priority: 2,
      suggested_estimate_minutes: 15,
    })
    expect(t.confidence).toBeGreaterThanOrEqual(0.75)
    expect(t.source_excerpt).toContain('presupuesto')
  })
  it('subjuntivo tras "necesito que"', () => {
    const [t] = extractWithRules(mail('Necesito que me envíes el contrato firmado mañana a las 12.'), ctx)
    expect(t.title).toBe('Enviar el contrato firmado')
    expect(t.suggested_due_at).toBe('2026-12-06T12:00:00+01:00')
  })
  it('imperativo con "por favor" y urgencia en el asunto', () => {
    const [t] = extractWithRules(mail('Por favor, revisa la propuesta adjunta.', 'URGENTE: propuesta'), ctx)
    expect(t.title).toBe('Revisar la propuesta adjunta')
    expect(t.suggested_priority).toBe(3)
  })
  it('usa el plazo del asunto si la frase no tiene', () => {
    const [t] = extractWithRules(mail('¿Puedes confirmar la asistencia?', 'Reunión del viernes'), ctx)
    expect(t.suggested_due_at).toBe('2026-12-11T18:00:00+01:00')
  })
  it('ignora correos informativos, firmas y avisos legales', () => {
    expect(extractWithRules(mail('Te informo de que la reunión salió bien. Un saludo.'), ctx)).toEqual([])
    expect(
      extractWithRules(
        mail('Gracias.\n--\nPor favor, no responda a este correo. Este mensaje es confidencial.'),
        ctx,
      ),
    ).toEqual([])
  })
  it('una pregunta sin interrogación no cuenta como petición', () => {
    expect(extractWithRules(mail('Ya me dirás si puedes venir'), ctx)).toEqual([])
  })
  it('varias peticiones, sin duplicados y como mucho 3', () => {
    const rows = extractWithRules(
      mail(
        '¿Puedes llamar a Pedro? ¿Puedes llamar a Pedro? Recuerda pagar la factura. ' +
          'No olvides reservar la sala. Hay que preparar la demo.',
      ),
      ctx,
    )
    expect(rows.map((r) => r.title)).toEqual(['Llamar a Pedro', 'Pagar la factura', 'Reservar la sala'])
  })
})
