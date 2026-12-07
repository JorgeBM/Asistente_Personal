import { getPlatform, onAppResume } from './index'

export interface NativeRequest {
  /** Texto compartido desde otra app (menú Compartir). */
  text: string | null
  /** Acción pedida por el widget de inicio. */
  action: 'quick-add' | null
}

/**
 * Peticiones que llegan a Tempo desde fuera en Android: menú Compartir y widget.
 * Se consultan al arrancar y al volver a primer plano (el intent llega con la app abierta o no).
 */
export function onNativeRequest(cb: (req: NativeRequest) => void): () => void {
  if (getPlatform() !== 'android') return () => undefined
  let stop = false
  const check = async () => {
    const { registerPlugin } = await import('@capacitor/core')
    const plugin = registerPlugin<{ getPending(): Promise<NativeRequest> }>('ShareTarget')
    const req = await plugin.getPending().catch(() => null)
    if (!stop && req && (req.text || req.action)) cb(req)
  }
  void check()
  const off = onAppResume(() => void check())
  return () => {
    stop = true
    off()
  }
}
