import { useMemo } from 'react'
import { useProfile, useUpdateProfile } from '../hooks/useSettings'
import { SettingsRow, SettingsSection } from './SettingsSection'

const FALLBACK_ZONES = ['Europe/Madrid', 'Atlantic/Canary', 'Europe/London', 'America/Mexico_City', 'UTC']
const field =
  'border-border bg-surface-raised text-body focus-visible:ring-ring h-8 rounded-md border px-2 outline-none focus-visible:ring-2'

/** Zona horaria (plazos de las sugerencias) y jornada (huecos propuestos al aprobar). */
export function PreferencesSection() {
  const { data: profile } = useProfile()
  const update = useUpdateProfile()
  const zones = useMemo(() => {
    const all =
      typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : FALLBACK_ZONES
    return profile && !all.includes(profile.timezone) ? [profile.timezone, ...all] : all
  }, [profile])
  if (!profile) return null

  const setHour = (key: 'workday_start' | 'workday_end', v: string) => {
    if (!/^\d{2}:\d{2}$/.test(v)) return
    const next = { workday_start: profile.workday_start, workday_end: profile.workday_end, [key]: v }
    if (next.workday_start < next.workday_end) update.mutate({ [key]: v })
  }

  return (
    <SettingsSection
      title="Preferencias"
      description="Se usan para interpretar plazos como «mañana» o «el viernes» y para proponerte huecos."
    >
      <SettingsRow>
        <label htmlFor="pref-tz" className="text-body flex-1">
          Zona horaria
        </label>
        <select
          id="pref-tz"
          value={profile.timezone}
          onChange={(e) => update.mutate({ timezone: e.target.value })}
          className={`${field} max-w-56`}
        >
          {zones.map((z) => (
            <option key={z} value={z}>
              {z.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </SettingsRow>
      <SettingsRow>
        <p className="text-body flex-1">Jornada</p>
        <input
          type="time"
          step={900}
          value={profile.workday_start}
          onChange={(e) => setHour('workday_start', e.target.value)}
          aria-label="Inicio de la jornada"
          className={`${field} tabular`}
        />
        <span className="text-muted-foreground">–</span>
        <input
          type="time"
          step={900}
          value={profile.workday_end}
          onChange={(e) => setHour('workday_end', e.target.value)}
          aria-label="Fin de la jornada"
          className={`${field} tabular`}
        />
      </SettingsRow>
    </SettingsSection>
  )
}
