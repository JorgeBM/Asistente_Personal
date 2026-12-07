import { toast } from 'sonner'
import { useTaskActions } from '@/features/tasks'
import { parseTaskInput, scheduleOptions } from '../model/parse'

/**
 * Crea una tarea a partir de una frase dictada (o escrita) y avisa con «Deshacer».
 * `fallbackDay`: día en el que se planifica si la frase no menciona ninguno.
 */
export function useVoiceCreate(fallbackDay: string | null = null) {
  const { create, update } = useTaskActions()

  return (text: string, source: 'voice' | 'command_bar' = 'voice'): boolean => {
    const parsed = parseTaskInput(text)
    if (!parsed.title) {
      toast.error('No he entendido la tarea, inténtalo de nuevo')
      return false
    }
    const opts = scheduleOptions(parsed, fallbackDay)
    const task = create(parsed.title, { ...opts, source: source === 'voice' ? 'manual' : source })
    const details = [
      parsed.dayLabel ?? (opts.planned_date ? null : 'Sin fecha'),
      parsed.time,
      `${opts.estimate_minutes} min`,
    ]
      .filter(Boolean)
      .join(' · ')
    toast(`Tarea creada: «${parsed.title}»`, {
      description: details,
      action: { label: 'Deshacer', onClick: () => update(task.id, { deleted_at: new Date().toISOString() }) },
    })
    return true
  }
}
