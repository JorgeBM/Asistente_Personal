import { describe, expect, it } from 'vitest'
import { hasCalendarAccess } from './calendar-access'

describe('hasCalendarAccess', () => {
  it('Google con calendario', () => {
    expect(hasCalendarAccess(['openid', 'https://www.googleapis.com/auth/calendar.readonly'])).toBe(true)
  })
  it('Microsoft con calendario', () => {
    expect(hasCalendarAccess(['Mail.Read', 'Calendars.Read'])).toBe(true)
  })
  it('solo correo, vacío o nulo', () => {
    expect(hasCalendarAccess(['https://www.googleapis.com/auth/gmail.readonly'])).toBe(false)
    expect(hasCalendarAccess([])).toBe(false)
    expect(hasCalendarAccess(null)).toBe(false)
  })
})
