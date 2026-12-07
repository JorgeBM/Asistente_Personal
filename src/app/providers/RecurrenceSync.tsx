import { useRecurrenceGenerator } from '@/features/tasks'

/** Genera las próximas ocurrencias de las tareas repetidas (sin render). */
export function RecurrenceSync() {
  useRecurrenceGenerator()
  return null
}
