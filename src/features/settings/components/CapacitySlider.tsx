import { useEffect, useRef, useState } from 'react'
import { formatDuration } from '@/lib/time'
import { useProfile, useUpdateProfile } from '../hooks/useSettings'

/** El valor se ve al instante; se guarda 400 ms después de soltar (1 escritura, no 1 por paso). */
export function CapacitySlider() {
  const { data: profile } = useProfile()
  const update = useUpdateProfile()
  const [draft, setDraft] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const value = draft ?? profile?.daily_capacity_minutes ?? 360

  const change = (v: number) => {
    setDraft(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      update.mutate({ daily_capacity_minutes: v }, { onSettled: () => setDraft(null) })
    }, 400)
  }

  return (
    <div className="flex items-center gap-4">
      <input
        type="range"
        min={120}
        max={600}
        step={30}
        value={value}
        onChange={(e) => change(Number(e.target.value))}
        className="flex-1 accent-[var(--primary)]"
        aria-label="Capacidad diaria"
      />
      <span className="text-heading tabular w-20 text-right">{formatDuration(value)}</span>
    </div>
  )
}
