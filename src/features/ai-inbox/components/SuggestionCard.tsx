import { forwardRef } from 'react'
import { motion } from 'framer-motion'
import { formatDistanceToNowStrict, isPast } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarDays, CalendarPlus, Check, Clock, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Kbd } from '@/components/common/Kbd'
import { AiBadge } from '@/components/common/AiBadge'
import { SwipeableRow } from '@/components/common/SwipeableRow'
import { categoryClasses } from '@/lib/ui/colors'
import { fmt, formatDuration } from '@/lib/time'
import { cn } from '@/lib/utils'
import type { AiSuggestion, MailProvider, Project } from '@/lib/supabase/types'

export type Decision = 'approve' | 'dismiss'

interface Props {
  s: AiSuggestion
  provider?: MailProvider
  /** Decisión tomada: fija la dirección de salida antes de desmontar */
  decision?: Decision
  project?: Project
  selected: boolean
  mobile: boolean
  compact?: boolean
  onSelect: () => void
  onApprove: () => void
  onApproveBacklog: () => void
  onSchedule: () => void
  onDismiss: () => void
}

function confidenceTone(c: number) {
  if (c >= 0.85) return 'text-success'
  if (c >= 0.7) return 'text-info'
  return 'text-warning'
}

/** Insignia del proveedor de correo (texto + color, nunca solo color). */
function ProviderBadge({ provider }: { provider?: MailProvider }) {
  if (!provider) return null
  return (
    <span
      className={cn(
        'text-micro shrink-0 rounded-sm px-1 font-semibold',
        provider === 'gmail' ? 'bg-cat-red/14 text-cat-red' : 'bg-cat-blue/14 text-cat-blue',
      )}
    >
      {provider === 'gmail' ? 'Gmail' : 'Outlook'}
    </span>
  )
}

const variants = {
  initial: { opacity: 0, y: -8, scale: 0.98 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring' as const, stiffness: 400, damping: 34 },
  },
}
/** Sale hacia la derecha si se aprueba, hacia la izquierda si se descarta. */
const exitFor = (d: Decision | undefined) => ({
  opacity: 0,
  x: d === 'dismiss' ? -80 : 80,
  height: 0,
  marginBottom: 0,
  transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
})

export const SuggestionCard = forwardRef<HTMLDivElement, Props>(function SuggestionCard(
  {
    s,
    provider,
    decision,
    project,
    selected,
    mobile,
    compact,
    onSelect,
    onApprove,
    onApproveBacklog,
    onSchedule,
    onDismiss,
  },
  ref,
) {
  const email = s.email
  const due = s.suggested_due_at ? new Date(s.suggested_due_at) : null
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation()
    fn()
  }

  return (
    <motion.div
      ref={ref}
      layout
      variants={variants}
      initial="initial"
      animate="animate"
      exit={exitFor(decision)}
      className="mb-2"
    >
      <SwipeableRow
        enabled={mobile}
        className="rounded-xl"
        right={{
          icon: Check,
          label: 'Aprobar',
          className: 'bg-success/20 text-success',
          onTrigger: onApprove,
        }}
        left={{ icon: X, label: 'Descartar', className: 'bg-danger/20 text-danger', onTrigger: onDismiss }}
      >
        <article
          onClick={onSelect}
          aria-selected={selected}
          className={cn(
            'bg-surface-raised shadow-card cursor-default space-y-2.5 rounded-xl border p-3 transition-colors duration-120',
            selected
              ? 'border-primary/60 ring-primary/30 ring-1'
              : 'border-border hover:border-border-strong',
            mobile && 'p-4',
          )}
        >
          {/* Origen: proveedor · remitente · asunto */}
          <div className="space-y-0.5">
            <div className="text-caption text-muted-foreground flex items-center gap-1.5">
              <ProviderBadge provider={provider} />
              <span className="text-foreground/90 min-w-0 truncate font-medium">
                {email?.from_name ?? 'Correo'}
              </span>
              <span className="tabular ml-auto shrink-0">
                hace {formatDistanceToNowStrict(new Date(email?.received_at ?? s.created_at), { locale: es })}
              </span>
            </div>
            {email?.subject && (
              <p className="text-caption text-muted-foreground truncate">Asunto: {email.subject}</p>
            )}
          </div>

          {/* Tarea propuesta */}
          <div className="flex items-start gap-2">
            <h3 className={cn('flex-1', mobile ? 'text-body-mobile font-semibold' : 'text-heading')}>
              {s.title}
            </h3>
            <AiBadge
              label={`${Math.round(s.confidence * 100)}%`}
              className={cn('mt-0.5 bg-transparent', confidenceTone(s.confidence))}
            />
          </div>

          {/* Por qué: extracto del correo */}
          {s.source_excerpt && !compact && (
            <p className="border-ai/50 text-small text-muted-foreground border-l-2 pl-2 italic">
              {s.source_excerpt}
            </p>
          )}

          {/* Metadatos detectados */}
          <div className="text-caption text-muted-foreground tabular flex flex-wrap items-center gap-x-3 gap-y-1">
            <span
              className={cn(
                'flex items-center gap-1',
                due ? (isPast(due) ? 'text-danger' : 'text-warning') : 'text-subtle-foreground',
              )}
            >
              <CalendarDays className="size-3" />
              {due ? `Fecha límite: ${fmt(due, 'EEE d MMM, HH:mm')}` : 'Sin fecha límite detectada'}
            </span>
            {s.suggested_estimate_minutes && (
              <span className="flex items-center gap-1">
                <Clock className="size-3" />
                {formatDuration(s.suggested_estimate_minutes)}
              </span>
            )}
            {project && (
              <span className="flex items-center gap-1">
                <span className={cn('size-1.5 rounded-full', categoryClasses[project.color].dot)} />
                {project.name}
              </span>
            )}
          </div>

          {/* Acciones de 1 clic */}
          <div className="flex items-center gap-1.5 pt-0.5">
            <Button
              variant="ghost"
              size={mobile ? 'lg' : 'sm'}
              className="text-muted-foreground hover:text-danger px-2"
              onClick={stop(onDismiss)}
            >
              <X /> Descartar {selected && !mobile && <Kbd>D</Kbd>}
            </Button>
            {!mobile && <div className="flex-1" />}
            {!compact && !mobile && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={stop(onApproveBacklog)}
              >
                Sin fecha
              </Button>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  size={mobile ? 'lg' : compact ? 'icon-sm' : 'sm'}
                  aria-label="Aprobar y programar en el calendario"
                  onClick={stop(onSchedule)}
                >
                  <CalendarPlus />
                  {!compact && !mobile && 'Al calendario'}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Aprobar y programar en el siguiente hueco libre</TooltipContent>
            </Tooltip>
            <Button size={mobile ? 'lg' : 'sm'} className={cn(mobile && 'flex-1')} onClick={stop(onApprove)}>
              <Check /> Aprobar{' '}
              {selected && !mobile && (
                <Kbd className="border-primary-foreground/30 bg-primary-foreground/15 text-primary-foreground">
                  A
                </Kbd>
              )}
            </Button>
          </div>
        </article>
      </SwipeableRow>
    </motion.div>
  )
})
