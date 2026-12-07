import { Check } from 'lucide-react'
import { ACCENTS, useUi, type Accent } from '@/lib/ui/store'
import { cn } from '@/lib/utils'

const labels: Record<Accent, string> = {
  indigo: 'Índigo',
  blue: 'Azul',
  teal: 'Turquesa',
  green: 'Verde',
  amber: 'Ámbar',
  pink: 'Rosa',
}

/** Cada muestra se pinta con su propio acento gracias a data-accent (mismos tokens que la app). */
export function AccentPicker() {
  const { accent, setAccent } = useUi()
  return (
    <div role="radiogroup" aria-label="Color de acento" className="flex flex-wrap gap-2">
      {ACCENTS.map((a) => (
        <button
          key={a}
          type="button"
          role="radio"
          aria-checked={accent === a}
          onClick={() => setAccent(a)}
          className={cn(
            'text-small flex h-9 items-center gap-2 rounded-full border pr-3 pl-1.5 transition-colors duration-120',
            accent === a
              ? 'border-border-strong bg-surface-overlay text-foreground'
              : 'border-border text-muted-foreground hover:border-border-strong',
          )}
        >
          <span
            data-accent={a}
            className="accent-swatch flex size-6 items-center justify-center rounded-full"
          >
            {accent === a && <Check className="size-3.5" />}
          </span>
          {labels[a]}
        </button>
      ))}
    </div>
  )
}
