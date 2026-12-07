import { useEffect } from 'react'
import { useBlocks } from '@/features/calendar'
import { useTasks } from '@/features/tasks'
import { buildReminders } from '@/lib/reminders/reminders'
import { scheduleReminders } from '@/lib/platform/notify'
import { useUi } from '@/lib/ui/store'

/** Mantiene programados los avisos con los datos de la caché (sin render). */
export function RemindersSync() {
  const settings = useUi((s) => s.reminders)
  const { data: tasks } = useTasks()
  const { data: blocks } = useBlocks()

  useEffect(() => {
    if (!tasks || !blocks) return
    const list = buildReminders(tasks, blocks, settings, new Date())
    void scheduleReminders(list).catch(() => undefined)
    // Android conserva lo programado; en web/Windows los temporizadores mueren con la pestaña.
  }, [tasks, blocks, settings])

  // Al reanudar tras horas de reposo, se recalcula el horizonte
  useEffect(() => {
    const t = setInterval(() => useUi.getState().setReminders({}), 6 * 60 * 60_000)
    return () => clearInterval(t)
  }, [])
  return null
}
