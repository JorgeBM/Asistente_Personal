import { useEffect } from 'react'
import { useUi } from '@/lib/ui/store'

const isTyping = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

/** Atajos globales de CLAUDE.md §5.6 (desktop). A/D/J/K los gestiona la Bandeja. */
export function useGlobalHotkeys(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      const ui = useUi.getState()
      const mod = e.ctrlKey || e.metaKey

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        ui.setCommandOpen(!ui.commandOpen)
        return
      }
      if (mod && e.key === '[') return void (e.preventDefault(), ui.toggleSidebar())
      if (mod && e.key === ']') return void (e.preventDefault(), ui.toggleRight())
      if (mod && e.key === '\\') return void (e.preventDefault(), ui.toggleFocus())
      if (mod || e.altKey || isTyping(e) || ui.commandOpen) return

      switch (e.key) {
        case 'c':
        case 'C': {
          e.preventDefault()
          ui.setRightTab('today')
          requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[data-quick-add]')?.focus())
          break
        }
        case 't':
        case 'T':
          ui.setCalendarMode('day')
          break
        case 'w':
        case 'W':
          ui.setCalendarMode('week')
          break
        case 'm':
        case 'M':
          ui.setCalendarMode('month')
          break
        case 'ArrowLeft':
          ui.step(-1)
          break
        case 'ArrowRight':
          ui.step(1)
          break
        case '.':
          ui.goToday()
          break
        case '?':
          ui.setShortcutsOpen(true)
          break
        default:
          return
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}
