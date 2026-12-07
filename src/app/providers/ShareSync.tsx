import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { splitSharedText } from '@/features/command-bar'
import { useTaskActions } from '@/features/tasks'
import { onNativeRequest } from '@/lib/platform/share-target'
import { toDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'

/** Android: crea una tarea con lo compartido desde otras apps y atiende el widget de inicio. */
export function ShareSync() {
  const actions = useTaskActions()
  const ref = useRef(actions)
  useEffect(() => {
    ref.current = actions
  })

  useEffect(
    () =>
      onNativeRequest(({ text, action }) => {
        if (action === 'quick-add') useUi.getState().setCommandOpen(true)
        if (!text) return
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
