import { useEffect, useState } from 'react'
import { minutesOfDay } from '@/lib/time'
import { PX_PER_MIN } from '../model/layout'

/** Línea de "ahora" que avanza cada minuto. */
export function NowIndicator() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])
  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
      style={{ top: minutesOfDay(now) * PX_PER_MIN }}
      aria-hidden
    >
      <div className="bg-danger -ml-1 size-2 rounded-full" />
      <div className="bg-danger h-px flex-1" />
    </div>
  )
}
