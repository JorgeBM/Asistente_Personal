import { describe, expect, it } from 'vitest'
import {
  diffBlocks,
  googleEventToBlock,
  graphEventToBlock,
  hasCalendarScope,
  isNoiseCalendar,
  safeUrl,
  syncWindow,
  type ExistingBlock,
  type ExternalBlock,
} from '../_shared/calendar-model.ts'

describe('googleEventToBlock', () => {
  it('convierte un evento con hora y enlace de Meet', () => {
    const b = googleEventToBlock({
      id: 'a1',
      summary: ' Claustro ',
      location: 'Aula 3',
      hangoutLink: 'https://meet.google.com/abc',
      start: { dateTime: '2026-12-07T10:00:00+01:00' },
      end: { dateTime: '2026-12-07T11:30:00+01:00' },
    })
    expect(b).toEqual({
      external_id: 'a1',
      title: 'Claustro',
      location: 'Aula 3',
      meeting_url: 'https://meet.google.com/abc',
      all_day: false,
      starts_at: '2026-12-07T09:00:00.000Z',
      ends_at: '2026-12-07T10:30:00.000Z',
    })
  })
  it('un día completo termina el mismo día (final exclusivo del proveedor)', () => {
    const b = googleEventToBlock({
      id: 'd',
      summary: 'Festivo',
      start: { date: '2026-12-08' },
      end: { date: '2026-12-09' },
    })
    expect(b?.all_day).toBe(true)
    expect(b?.starts_at).toBe('2026-12-08T00:00:00.000Z')
    expect(b?.ends_at.slice(0, 10)).toBe('2026-12-08')
  })
  it('varios días completos', () => {
    const b = googleEventToBlock({ id: 'v', start: { date: '2026-12-08' }, end: { date: '2026-12-11' } })
    expect(b?.ends_at.slice(0, 10)).toBe('2026-12-10')
    expect(b?.title).toBe('(Sin título)')
  })
  it('descarta cancelados y eventos incompletos', () => {
    expect(googleEventToBlock({ id: 'x', status: 'cancelled', start: { date: '2026-12-08' } })).toBeNull()
    expect(googleEventToBlock({ start: { date: '2026-12-08' } })).toBeNull()
    expect(googleEventToBlock({ id: 'y', start: { dateTime: '2026-12-07T10:00:00Z' } })).toBeNull()
    expect(
      googleEventToBlock({
        id: 'z',
        start: { dateTime: '2026-12-07T10:00:00Z' },
        end: { dateTime: '2026-12-07T10:00:00Z' },
      }),
    ).toBeNull()
  })
  it('ignora enlaces que no son http(s)', () => {
    const b = googleEventToBlock({
      id: 'j',
      hangoutLink: 'javascript:alert(1)',
      start: { dateTime: '2026-12-07T10:00:00Z' },
      end: { dateTime: '2026-12-07T11:00:00Z' },
    })
    expect(b?.meeting_url).toBeNull()
    expect(safeUrl('ftp://x')).toBeNull()
  })
})

describe('graphEventToBlock', () => {
  it('interpreta las fechas sin zona como UTC', () => {
    const b = graphEventToBlock({
      id: 'g1',
      subject: 'Tutoría',
      start: { dateTime: '2026-12-07T09:00:00.0000000' },
      end: { dateTime: '2026-12-07T09:30:00.0000000' },
      onlineMeeting: { joinUrl: 'https://teams.microsoft.com/l/meetup-join/x' },
      location: { displayName: '' },
    })
    expect(b?.starts_at).toBe('2026-12-07T09:00:00.000Z')
    expect(b?.location).toBeNull()
    expect(b?.meeting_url).toContain('teams.microsoft.com')
  })
  it('día completo y cancelado', () => {
    const b = graphEventToBlock({
      id: 'g2',
      isAllDay: true,
      start: { dateTime: '2026-12-08T00:00:00.0000000' },
      end: { dateTime: '2026-12-09T00:00:00.0000000' },
    })
    expect(b?.all_day).toBe(true)
    expect(b?.ends_at.slice(0, 10)).toBe('2026-12-08')
    expect(
      graphEventToBlock({
        id: 'g3',
        isCancelled: true,
        start: { dateTime: '2026-12-08T00:00:00' },
        end: { dateTime: '2026-12-08T01:00:00' },
      }),
    ).toBeNull()
  })
})

describe('permisos y ventana', () => {
  it('detecta el permiso de calendario', () => {
    expect(hasCalendarScope(['https://www.googleapis.com/auth/calendar.readonly'])).toBe(true)
    expect(hasCalendarScope(['openid', 'Calendars.Read', 'Mail.Read'])).toBe(true)
    expect(hasCalendarScope(['https://www.googleapis.com/auth/gmail.readonly'])).toBe(false)
    expect(hasCalendarScope(null)).toBe(false)
  })
  it('calendarios de ruido', () => {
    expect(isNoiseCalendar('es.spain#holiday@group.v.calendar.google.com')).toBe(true)
    expect(isNoiseCalendar('yo@gmail.com')).toBe(false)
  })
  it('ventana: 7 días atrás, 60 adelante', () => {
    const w = syncWindow(new Date('2026-12-10T00:00:00Z'))
    expect(w.from).toBe('2026-12-03T00:00:00.000Z')
    expect(w.to).toBe('2027-02-08T00:00:00.000Z')
  })
})

describe('diffBlocks', () => {
  const blk = (id: string, title = 'T'): ExternalBlock => ({
    external_id: id,
    title,
    starts_at: '2026-12-07T09:00:00.000Z',
    ends_at: '2026-12-07T10:00:00.000Z',
    all_day: false,
    location: null,
    meeting_url: null,
  })
  const ex = (id: string, over: Partial<ExistingBlock> = {}): ExistingBlock => ({
    id: `row-${id}`,
    external_id: id,
    title: 'T',
    starts_at: '2026-12-07T09:00:00+00:00',
    ends_at: '2026-12-07T10:00:00+00:00',
    all_day: false,
    location: null,
    meeting_url: null,
    deleted_at: null,
    ...over,
  })
  it('sin cambios no escribe nada (mismo instante en otro formato)', () => {
    expect(diffBlocks([blk('a')], [ex('a')])).toEqual({ insert: [], update: [], remove: [] })
  })
  it('detecta nuevos, cambiados y desaparecidos', () => {
    const d = diffBlocks([blk('a', 'Nuevo título'), blk('n')], [ex('a'), ex('gone')])
    expect(d.insert.map((b) => b.external_id)).toEqual(['n'])
    expect(d.update.map((u) => u.id)).toEqual(['row-a'])
    expect(d.remove).toEqual(['row-gone'])
  })
  it('recupera uno borrado antes y no vuelve a borrar lo ya borrado', () => {
    const d = diffBlocks(
      [blk('a')],
      [ex('a', { deleted_at: '2026-12-01T00:00:00Z' }), ex('b', { deleted_at: '2026-12-01T00:00:00Z' })],
    )
    expect(d.update.map((u) => u.id)).toEqual(['row-a'])
    expect(d.remove).toEqual([])
  })
  it('ignora duplicados del proveedor', () => {
    expect(diffBlocks([blk('a'), blk('a')], []).insert).toHaveLength(1)
  })
})
