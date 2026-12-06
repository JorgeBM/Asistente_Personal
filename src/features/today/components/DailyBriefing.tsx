import { AnimatePresence, motion } from 'framer-motion'
import { AlarmClock, CalendarClock, Gauge, Sparkles, Sunrise, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSuggestions } from '@/features/ai-inbox'
import { useDailyLoad } from '@/features/calendar'
import { useTasks } from '@/features/tasks'
import { loadLabels } from '@/lib/ui/colors'
import { formatDuration, formatTime, toDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'
import { cn } from '@/lib/utils'
import { buildBriefing } from '../model/briefing'

/** Resumen del día: aparece la primera vez que abres "Hoy" cada día; se cierra hasta mañana. */
export function DailyBriefing() {
  const { data: tasks, isSuccess } = useTasks()
  const { load, capacity } = useDailyLoad()
  const { pending } = useSuggestions()
  const { briefingSeenOn, setBriefingSeenOn, setView } = useUi()
  const today = toDateString(new Date())
  const visible = isSuccess && briefingSeenOn !== today
  const b = buildBriefing(tasks ?? [], today, load.get(today), pending.length)

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.section
          aria-label="Resumen del día"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.18 }}
          className="overflow-hidden"
        >
          <div className="border-border bg-surface-raised space-y-3 rounded-xl border p-3">
            <div className="flex items-start gap-2">
              <Sunrise className="text-primary mt-0.5 size-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <h2 className="text-heading">Resumen del día</h2>
                <p className="text-small text-muted-foreground">{b.headline}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label="Cerrar el resumen hasta mañana"
                onClick={() => setBriefingSeenOn(today)}
              >
                <X />
              </Button>
            </div>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat
                icon={Gauge}
                label="Carga"
                tone={b.level >= 4 ? 'danger' : b.level === 3 ? 'warning' : null}
              >
                {formatDuration(b.plannedMinutes)} de {formatDuration(capacity)} · {loadLabels[b.level]}
              </Stat>
              <Stat icon={AlarmClock} label="Atrasadas" tone={b.overdue.length ? 'warning' : null}>
                {b.overdue.length}
              </Stat>
              <Stat icon={CalendarClock} label="Vencen hoy">
                {b.dueToday.length === 0
                  ? '0'
                  : `${b.dueToday.length} · primera a las ${formatTime(b.dueToday[0].due_at!)}`}
              </Stat>
              <Stat icon={Sparkles} label="Bandeja" tone={b.suggestions ? 'ai' : null}>
                {b.suggestions === 0 ? (
                  'Sin sugerencias'
                ) : (
                  <button type="button" className="hover:underline" onClick={() => setView('inbox')}>
                    {b.suggestions} por revisar
                  </button>
                )}
              </Stat>
            </dl>
            {(b.overdue.length > 0 || b.dueToday.length > 0) && (
              <ul className="text-small space-y-1">
                {[...b.dueToday, ...b.overdue].slice(0, 4).map((t) => (
                  <li key={t.id} className="flex items-center gap-2">
                    <span
                      className={cn(
                        'text-micro w-16 shrink-0 font-medium uppercase',
                        b.overdue.includes(t) ? 'text-warning' : 'text-muted-foreground',
                      )}
                    >
                      {b.overdue.includes(t) ? 'Atrasada' : formatTime(t.due_at!)}
                    </span>
                    <span className="truncate">{t.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}

const tones = { danger: 'text-danger', warning: 'text-warning', ai: 'text-ai' } as const

function Stat({
  icon: Icon,
  label,
  tone,
  children,
}: {
  icon: typeof Gauge
  label: string
  tone?: keyof typeof tones | null
  children: React.ReactNode
}) {
  return (
    <div className="bg-surface border-border rounded-lg border px-2.5 py-2">
      <dt className="text-micro text-muted-foreground flex items-center gap-1 font-medium uppercase">
        <Icon className="size-3" /> {label}
      </dt>
      <dd className={cn('text-small tabular mt-0.5', tone ? tones[tone] : 'text-foreground')}>{children}</dd>
    </div>
  )
}
