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

/** Vibración háptica corta: motor háptico de Android; vibración simple en el resto. */
export function hapticTick() {
  if (getPlatform() === 'android') {
    void import('@capacitor/haptics').then(({ Haptics, ImpactStyle }) =>
      Haptics.impact({ style: ImpactStyle.Light }),
    )
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate?.(10)
  }
}

/** Barra de estado de Android acorde al tema (iconos claros sobre fondo oscuro y viceversa). */
export function setStatusBarTheme(dark: boolean) {
  if (getPlatform() !== 'android') return
  void import('@capacitor/status-bar').then(({ StatusBar, Style }) => {
    void StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light })
    void StatusBar.setBackgroundColor({ color: dark ? '#14161A' : '#F7F7F8' })
  })
}

/**
 * Botón «atrás» del sistema (Android). `handler` devuelve true si lo atendió
 * (cerrar un panel, volver a Hoy); si no, la app pasa a segundo plano.
 */
export function onBackButton(handler: () => boolean): () => void {
  if (getPlatform() !== 'android') return () => undefined
  let remove: (() => void) | undefined
  let cancelled = false
  void import('@capacitor/app').then(async ({ App }) => {
    const h = await App.addListener('backButton', () => {
      if (!handler()) void App.minimizeApp()
    })
    if (cancelled) void h.remove()
    else remove = () => void h.remove()
  })
  return () => {
    cancelled = true
    remove?.()
  }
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
