import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Checkbox } from '@/components/ui/checkbox'
import { notifyPermission, requestNotifyPermission, sendTestNotification } from '@/lib/platform/notify'
import { useUi } from '@/lib/ui/store'
import { SettingsRow, SettingsSection } from './SettingsSection'

const field =
  'border-border bg-surface-raised text-body focus-visible:ring-ring h-8 rounded-md border px-2 outline-none focus-visible:ring-2'
const LEADS = [0, 5, 10, 15, 30, 60]

/** Avisos de eventos, tareas con hora y resumen diario. Ajuste propio de cada dispositivo. */
export function NotificationsSection() {
  const { reminders, setReminders } = useUi()
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    void notifyPermission().then((p) => setDenied(p === 'denied' || p === 'unsupported'))
  }, [])

  const toggle = async (on: boolean) => {
    if (on && !(await requestNotifyPermission())) {
      setDenied(true)
      toast.error('No hay permiso para avisarte', {
        description: 'Actívalo en los ajustes del sistema para Tempo.',
      })
      return
    }
    setDenied(false)
    setReminders({ enabled: on })
    if (on) void sendTestNotification()
  }

  return (
    <SettingsSection
      title="Recordatorios"
      description="Avisos en este dispositivo. En Android suenan aunque la app esté cerrada."
    >
      <SettingsRow>
        <label htmlFor="rem-on" className="text-body flex-1">
          Avisarme de eventos y tareas con hora
        </label>
        <Checkbox id="rem-on" checked={reminders.enabled} onCheckedChange={(v) => void toggle(!!v)} />
      </SettingsRow>
      {denied && (
        <p className="text-small text-warning px-1">
          El sistema no deja que Tempo envíe avisos. Permítelos en sus ajustes y vuelve a activarlos.
        </p>
      )}
      {reminders.enabled && (
        <>
          <SettingsRow>
            <label htmlFor="rem-lead" className="text-body flex-1">
              Antelación
            </label>
            <select
              id="rem-lead"
              value={reminders.leadMinutes}
              onChange={(e) => setReminders({ leadMinutes: Number(e.target.value) })}
              className={field}
            >
              {LEADS.map((m) => (
                <option key={m} value={m}>
                  {m === 0 ? 'A la hora' : m === 60 ? '1 hora antes' : `${m} min antes`}
                </option>
              ))}
            </select>
          </SettingsRow>
          <SettingsRow>
            <label htmlFor="rem-sum" className="text-body flex-1">
              Resumen diario
            </label>
            <input
              type="time"
              value={reminders.summaryTime}
              disabled={!reminders.summary}
              onChange={(e) => e.target.value && setReminders({ summaryTime: e.target.value })}
              aria-label="Hora del resumen diario"
              className={`${field} tabular`}
            />
            <Checkbox
              id="rem-sum"
              checked={reminders.summary}
              onCheckedChange={(v) => setReminders({ summary: !!v })}
            />
          </SettingsRow>
        </>
      )}
    </SettingsSection>
  )
}
