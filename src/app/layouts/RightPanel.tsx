import { useRef } from 'react'
import { motion } from 'framer-motion'
import { PanelRightClose } from 'lucide-react'
import { InboxView, useSuggestions } from '@/features/ai-inbox'
import { TodayView } from '@/features/today'
import { transitions } from '@/lib/motion'
import { useUi, type RightTab } from '@/lib/ui/store'
import { cn } from '@/lib/utils'
import { IconButton } from './Sidebar'

/** Panel contextual derecho (320–400 px, redimensionable): Hoy o Bandeja de IA. */
export function RightPanel({ hidden }: { hidden: boolean }) {
  const ui = useUi()
  const { pending } = useSuggestions()
  const dragging = useRef<{ x: number; w: number } | null>(null)
  // Si la vista principal ya es Hoy/Bandeja, el panel muestra la otra
  const tab: RightTab = ui.view === 'today' ? 'inbox' : ui.view === 'inbox' ? 'today' : ui.rightTab

  return (
    <motion.aside
      initial={false}
      animate={{ width: hidden ? 0 : ui.rightWidth, opacity: hidden ? 0 : 1 }}
      transition={transitions.view}
      className="border-border bg-surface relative flex h-full shrink-0 flex-col overflow-hidden border-l"
      aria-label="Panel contextual"
    >
      {/* Tirador para redimensionar */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Redimensionar panel"
        className="hover:bg-primary/40 active:bg-primary/60 absolute inset-y-0 left-0 z-50 w-1 cursor-col-resize transition-colors duration-120"
        onPointerDown={(e) => {
          dragging.current = { x: e.clientX, w: ui.rightWidth }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!dragging.current) return
          ui.setRightWidth(dragging.current.w + (dragging.current.x - e.clientX))
        }}
        onPointerUp={() => (dragging.current = null)}
      />

      <div
        className="border-border flex h-12 shrink-0 items-center gap-1 border-b px-2"
        style={{ minWidth: ui.rightWidth }}
      >
        {(['today', 'inbox'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => ui.setRightTab(t)}
            disabled={(t === 'today' && ui.view === 'today') || (t === 'inbox' && ui.view === 'inbox')}
            className={cn(
              'text-body relative flex h-8 items-center gap-1.5 rounded-md px-2.5 transition-colors duration-120 disabled:hidden',
              tab === t ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t === 'today' ? 'Hoy' : 'Bandeja de IA'}
            {t === 'inbox' && pending.length > 0 && (
              <span className="bg-ai/15 text-micro text-ai tabular rounded-full px-1.5 font-semibold">
                {pending.length}
              </span>
            )}
            {tab === t && (
              <motion.span
                layoutId="right-tab"
                className="bg-primary absolute inset-x-2 -bottom-[9px] h-0.5 rounded-full"
              />
            )}
          </button>
        ))}
        <div className="flex-1" />
        <IconButton label="Ocultar panel" kbd="Ctrl ]" onClick={ui.toggleRight}>
          <PanelRightClose className="size-4" />
        </IconButton>
      </div>

      <div className="min-h-0 flex-1" style={{ minWidth: ui.rightWidth }}>
        {tab === 'today' ? <TodayView /> : <InboxView variant="panel" keyboard={ui.view !== 'inbox'} />}
      </div>
    </motion.aside>
  )
}
