import { getPlatform, onAppResume } from './index'

/**
 * Texto que otras apps comparten con Tempo (menú Compartir de Android).
 * Se consulta al arrancar y al volver a primer plano (el intent llega con la app abierta o no).
 */
export function onSharedText(cb: (text: string) => void): () => void {
  if (getPlatform() !== 'android') return () => undefined
  let stop = false
  const check = async () => {
    const { registerPlugin } = await import('@capacitor/core')
    const plugin = registerPlugin<{ getPending(): Promise<{ text: string | null }> }>('ShareTarget')
    const { text } = await plugin.getPending().catch(() => ({ text: null }))
    if (!stop && text) cb(text)
  }
  void check()
  const off = onAppResume(() => void check())
  return () => {
    stop = true
    off()
  }
}
