import { differenceInMinutes, format, startOfDay } from 'date-fns'
import { es } from 'date-fns/locale'

export const SNAP_MINUTES = 15
export const MINUTES_PER_DAY = 24 * 60

export function snapMinutes(minutes: number, step = SNAP_MINUTES): number {
  return Math.round(minutes / step) * step
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

/** Minutos desde el inicio del día local. */
export function minutesOfDay(date: Date): number {
  return differenceInMinutes(date, startOfDay(date))
}

/** Fecha local a partir de un día y unos minutos desde medianoche. */
export function atMinutes(day: Date, minutes: number): Date {
  const d = startOfDay(day)
  d.setMinutes(minutes)
  return d
}

export function formatTime(date: Date | string): string {
  return format(typeof date === 'string' ? new Date(date) : date, 'HH:mm')
}

export function formatMinutesAsTime(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** "1 h 30 min", "45 min" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h && m) return `${h} h ${m} min`
  if (h) return `${h} h`
  return `${m} min`
}

export const toDateString = (d: Date) => format(d, 'yyyy-MM-dd')
/** 'yyyy-MM-dd' → Date local (sin desfase UTC) */
export const fromDateString = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const fmt = (d: Date, pattern: string) => format(d, pattern, { locale: es })
