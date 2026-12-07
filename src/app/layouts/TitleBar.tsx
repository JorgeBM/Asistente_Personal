import { Minus, Square, X } from 'lucide-react'
import { windowControls } from '@/lib/platform/window'

const btn =
  'text-muted-foreground hover:bg-surface-overlay hover:text-foreground focus-visible:ring-ring grid h-full w-11 place-items-center outline-none focus-visible:ring-2 focus-visible:ring-inset'

/** Barra de título propia (Tauri sin decoración nativa, CLAUDE.md §5.5). */
export function TitleBar() {
  return (
    <div
      data-tauri-drag-region
      className="bg-surface border-border flex h-8 shrink-0 items-center border-b select-none"
      onDoubleClick={() => void windowControls.toggleMaximize()}
    >
      <span data-tauri-drag-region className="text-caption text-muted-foreground flex-1 px-3">
        Tempo
      </span>
      <button className={btn} aria-label="Minimizar" onClick={() => void windowControls.minimize()}>
        <Minus className="size-4" />
      </button>
      <button className={btn} aria-label="Maximizar" onClick={() => void windowControls.toggleMaximize()}>
        <Square className="size-3" />
      </button>
      <button
        className={`${btn} hover:!bg-danger hover:!text-primary-foreground`}
        aria-label="Cerrar a la bandeja"
        onClick={() => void windowControls.close()}
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
