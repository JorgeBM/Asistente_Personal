import { useSyncExternalStore } from 'react'

/**
 * Única puerta de entrada a APIs nativas (CLAUDE.md §3, regla 4).
 * Tauri (Windows) y Capacitor (Android) se cargan bajo demanda; en web no se descargan.
 */
export { isDictationSupported, startDictation } from './speech'
export type { DictationCallbacks, DictationHandle } from './speech'

export type Platform = 'windows' | 'android' | 'web'

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown
    Capacitor?: { getPlatform?: () => string }
  }
}

export function getPlatform(): Platform {
  if (typeof window === 'undefined') return 'web'
  if (window.__TAURI_INTERNALS__) return 'windows'
  if (window.Capacitor?.getPlatform?.() === 'android') return 'android'
  return 'web'
}

export const isNative = () => getPlatform() !== 'web'

/**
 * Abre una URL fuera de la app: navegador del sistema en nativo (Google no permite
 * OAuth dentro de un WebView), navegación normal en web.
 */
export async function openExternal(url: string): Promise<void> {
  const p = getPlatform()
  if (p === 'android') {
    const { Browser } = await import('@capacitor/browser')
    await Browser.open({ url })
  } else if (p === 'windows') {
    const { openUrl } = await import('@tauri-apps/plugin-opener')
    await openUrl(url)
  } else {
    window.location.assign(url)
  }
}

/** Avisa cuando la app vuelve a primer plano (p. ej. tras el navegador del sistema). */
export function onAppResume(cb: () => void): () => void {
  const onVisible = () => document.visibilityState === 'visible' && cb()
  window.addEventListener('focus', cb)
  document.addEventListener('visibilitychange', onVisible)
  let removeNative: (() => void) | undefined
  let cancelled = false
  if (getPlatform() === 'android') {
    void import('@capacitor/app').then(async ({ App }) => {
      const handle = await App.addListener('resume', cb)
      if (cancelled) void handle.remove()
      else removeNative = () => void handle.remove()
    })
  }
  return () => {
    cancelled = true
    window.removeEventListener('focus', cb)
    document.removeEventListener('visibilitychange', onVisible)
    removeNative?.()
  }
}

/** Vibración háptica corta (Android). En Fase 5 → @capacitor/haptics. */
export function hapticTick() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.(10)
}

const MOBILE_QUERY = '(max-width: 767px)'

function subscribe(cb: () => void) {
  const mq = window.matchMedia(MOBILE_QUERY)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

/** true → MobileShell (CLAUDE.md §4.4) */
export function useIsMobile(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => getPlatform() === 'android' || window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  )
}
