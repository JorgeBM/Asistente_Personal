import { useSyncExternalStore } from 'react'

/**
 * Única puerta de entrada a APIs nativas (CLAUDE.md §3, regla 4).
 * Fase 5: aquí se conectarán Tauri (Windows) y Capacitor (Android).
 */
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
