import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { splitSharedText } from '@/features/command-bar'
import { useTaskActions } from '@/features/tasks'
import { onSharedText } from '@/lib/platform/share-target'
import { toDateString } from '@/lib/time'

/** Crea una tarea para hoy con lo que otras apps comparten con Tempo. */
export function ShareSync() {
  const actions = useTaskActions()
  const ref = useRef(actions)
  useEffect(() => {
    ref.current = actions
  })

  useEffect(
    () =>
      onSharedText((text) => {
        const { title, notes } = splitSharedText(text)
        const task = ref.current.create(title, { notes, planned_date: toDateString(new Date()) })
        toast('Añadida a Hoy', {
          description: title,
          action: {
            label: 'Deshacer',
            onClick: () => ref.current.update(task.id, { deleted_at: new Date().toISOString() }),
          },
        })
      }),
    [],
  )
  return null
}
