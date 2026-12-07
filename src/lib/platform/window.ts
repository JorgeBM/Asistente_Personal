import { getPlatform } from './index'

/** Controles de la ventana propia de Windows (barra de título personalizada). */
export const hasCustomTitleBar = () => getPlatform() === 'windows'

async function win() {
  const { getCurrentWindow } = await import('@tauri-apps/api/window')
  return getCurrentWindow()
}

export const windowControls = {
  minimize: async () => (await win()).minimize(),
  toggleMaximize: async () => (await win()).toggleMaximize(),
  /** Cierra a la bandeja: Tempo sigue vivo para los recordatorios. */
  close: async () => (await win()).close(),
}

/** Atajo global (Ctrl+Alt+T) o menú de la bandeja: abrir la captura rápida. */
export function onQuickAddRequest(cb: () => void): () => void {
  if (getPlatform() !== 'windows') return () => undefined
  let off: (() => void) | undefined
  let stop = false
  void import('@tauri-apps/api/event').then(async ({ listen }) => {
    const un = await listen('quick-add', cb)
    if (stop) un()
    else off = un
  })
  return () => {
    stop = true
    off?.()
  }
}
