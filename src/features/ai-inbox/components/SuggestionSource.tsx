import { AiBadge } from '@/components/common/AiBadge'
import { cn } from '@/lib/utils'

const tone = (c: number) => (c >= 0.85 ? 'text-success' : c >= 0.7 ? 'text-info' : 'text-warning')

/** Confianza + origen: ✦ si la propuso la IA; «Reglas» si la detectó el extractor gratuito sin IA. */
export function SuggestionSource({ model, confidence }: { model: string; confidence: number }) {
  const pct = `${Math.round(confidence * 100)}%`
  if (model.startsWith('reglas'))
    return (
      <span
        className="text-micro text-muted-foreground border-border mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-sm border px-1 font-medium"
        title="Detectada por reglas, sin IA"
      >
        Reglas · {pct}
      </span>
    )
  return <AiBadge label={pct} className={cn('mt-0.5 bg-transparent', tone(confidence))} />
}
