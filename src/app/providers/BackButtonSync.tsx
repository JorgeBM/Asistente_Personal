import { useEffect } from 'react'
import { onBackButton } from '@/lib/platform'
import { useUi } from '@/lib/ui/store'

/** «Atrás» en Android: cierra el panel abierto; si no hay, vuelve a Hoy; en Hoy minimiza la app. */
export function BackButtonSync() {
  useEffect(
    () =>
      onBackButton(() => {
        const open = document.querySelector('[role="dialog"][data-state="open"]')
        if (open) {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
          return true
        }
        const ui = useUi.getState()
        if (ui.view !== 'today') {
          ui.setView('today')
          return true
        }
        return false
      }),
    [],
  )
  return null
}
