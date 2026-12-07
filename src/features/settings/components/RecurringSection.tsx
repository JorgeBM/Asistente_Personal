import { Repeat, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { describeRecurrence, useRecurringTemplates, useTaskActions, useTasks } from '@/features/tasks'
import { toDateString } from '@/lib/time'
import { SettingsRow, SettingsSection } from './SettingsSection'

/** Series de tareas repetidas. Detener una serie borra también sus ocurrencias futuras sin completar. */
export function RecurringSection() {
  const { data: templates = [] } = useRecurringTemplates()
  const { data: tasks = [] } = useTasks()
  const { update } = useTaskActions()
  if (templates.length === 0) return null

  const stop = (id: string, title: string) => {
    const today = toDateString(new Date())
    const future = tasks.filter(
      (t) =>
        t.recurrence_template_id === id &&
        t.status !== 'done' &&
        t.planned_date !== null &&
        t.planned_date >= today &&
        !t.deleted_at,
    )
    const now = new Date().toISOString()
    update(id, { deleted_at: now })
    future.forEach((t) => update(t.id, { deleted_at: now }))
    toast(`Serie «${title}» detenida`, {
      action: {
        label: 'Deshacer',
        onClick: () => {
          update(id, { deleted_at: null })
          future.forEach((t) => update(t.id, { deleted_at: null }))
        },
      },
    })
  }

  return (
    <SettingsSection
      title="Tareas repetidas"
      description="Escribe «corregir exámenes cada viernes» en la barra rápida para crear una."
    >
      {templates.map((t) => (
        <SettingsRow key={t.id}>
          <Repeat className="text-muted-foreground size-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-body truncate">{t.title}</p>
            <p className="text-caption text-muted-foreground">{describeRecurrence(t.recurrence_rule)}</p>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label={`Detener ${t.title}`} onClick={() => stop(t.id, t.title)}>
            <Trash2 />
          </Button>
        </SettingsRow>
      ))}
    </SettingsSection>
  )
}
