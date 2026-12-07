import { useEffect, useRef } from 'react'
import { setStatusBarTheme } from '@/lib/platform'
import { useUi } from '@/lib/ui/store'

/** Aplica la clase .dark en <html> según el tema elegido (o el del sistema), con fundido suave. */
export function ThemeSync() {
  const theme = useUi((s) => s.theme)
  const accent = useUi((s) => s.accent)
  const first = useRef(true)
  useEffect(() => {
    document.documentElement.dataset.accent = accent
  }, [accent])
  useEffect(() => {
    const root = document.documentElement
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let timer: number | undefined
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches)
      if (!first.current && !reduced) {
        root.classList.add('theme-transition')
        window.clearTimeout(timer)
        timer = window.setTimeout(() => root.classList.remove('theme-transition'), 300)
      }
      first.current = false
      root.classList.toggle('dark', dark)
      setStatusBarTheme(dark)
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#14161A' : '#F7F7F8')
    }
    apply()
    mq.addEventListener('change', apply)
    return () => {
      mq.removeEventListener('change', apply)
      window.clearTimeout(timer)
    }
  }, [theme])
  return null
}
