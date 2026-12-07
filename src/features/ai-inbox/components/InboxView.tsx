import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Inbox, Sparkles, Zap } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/common/EmptyState'
import { Kbd } from '@/components/common/Kbd'
import { useAccounts } from '@/features/accounts'
import { useProjectMap, useRules, useProfile } from '@/features/settings'
import { findNextFreeSlot, useBlockActions, useBlocks } from '@/features/calendar'
import { toast } from 'sonner'
import type { MailProvider } from '@/lib/supabase/types'
import { useIsMobile } from '@/lib/platform'
import { toDateString } from '@/lib/time'
import { useUi } from '@/lib/ui/store'
import { cn } from '@/lib/utils'
import { useSuggestionActions, useSuggestions } from '../hooks/useSuggestions'
import { SuggestionCard, type Decision } from './SuggestionCard'
import { SyncMailButton } from './SyncMailButton'

const isTyping = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

/** Bandeja de IA: tareas detectadas en correos, aprobar/descartar con 1 clic. */
export function InboxView({
  variant = 'main',
  keyboard = true,
}: {
  variant?: 'main' | 'panel'
  keyboard?: boolean
}) {
  const mobile = useIsMobile()
  const { pending: all, isLoading } = useSuggestions()
  const { approve, dismiss } = useSuggestionActions()
  const projects = useProjectMap()
  const { data: rules = [] } = useRules()
  const { data: accounts = [] } = useAccounts()
  const { data: blocks = [] } = useBlocks()
  const { data: profile } = useProfile()
  const blockActions = useBlockActions()
  const [filter, setFilter] = useState<'all' | MailProvider>('all')
  const providerOf = (accountId?: string) => accounts.find((a) => a.id === accountId)?.provider
  const setView = useUi((s) => s.setView)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [decisions, setDecisions] = useState<Record<string, Decision>>({})
  const compact = variant === 'panel'

  const pending = filter === 'all' ? all : all.filter((x) => providerOf(x.email?.account_id) === filter)
  const selectedIndex = Math.max(
    0,
    pending.findIndex((s) => s.id === selectedId),
  )
  const selected = pending[selectedIndex]

  const decide = (id: string, d: Decision, mode: 'today' | 'backlog' | 'calendar' = 'today') => {
    const s = pending.find((x) => x.id === id)
    if (!s) return
    // 1) Render con la decisión (dirección de salida) y selección de la siguiente
    setDecisions((m) => ({ ...m, [id]: d }))
    const next = pending[pending.indexOf(s) + 1] ?? pending[pending.indexOf(s) - 1]
    setSelectedId(next?.id ?? null)
    // 2) En el siguiente frame, la mutación optimista la retira de la lista
    requestAnimationFrame(() => {
      if (d === 'dismiss') return dismiss(s)
      if (mode !== 'calendar') return void approve(s, mode === 'backlog' ? null : toDateString(new Date()))
      // Aprobar y programar: siguiente hueco libre de la jornada
      const duration = s.suggested_estimate_minutes ?? 30
      const slot = findNextFreeSlot(blocks, duration, {
        start: profile?.workday_start ?? '09:00',
        end: profile?.workday_end ?? '18:00',
      })
      if (!slot) {
        toast.warning('No hay huecos libres en los próximos 7 días; la añado a Hoy')
        return void approve(s, toDateString(new Date()))
      }
      approve(s, slot.day, true)
        .then((task) => blockActions.scheduleTask(task, slot.day, slot.startMin))
        .catch(() => {})
    })
  }

  // Atajos: A aprobar · D descartar · J/K navegar (CLAUDE.md §5.6)
  useEffect(() => {
    if (!keyboard || mobile) return
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey || !selected) return
      const k = e.key.toLowerCase()
      if (k === 'a') decide(selected.id, 'approve')
      else if (k === 'd') decide(selected.id, 'dismiss')
      else if (k === 'j') setSelectedId(pending[Math.min(pending.length - 1, selectedIndex + 1)]?.id ?? null)
      else if (k === 'k') setSelectedId(pending[Math.max(0, selectedIndex - 1)]?.id ?? null)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const activeRules = rules.filter((r) => r.is_enabled).length

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header
        className={cn(
          'shrink-0 px-4',
          compact ? 'pt-3 pb-2' : mobile ? 'pt-4 pb-3' : 'border-border flex h-12 items-center border-b',
        )}
      >
        <div className="flex flex-1 items-center gap-2">
          {!compact && <h1 className={cn(mobile ? 'text-display' : 'text-title')}>Bandeja de IA</h1>}
          {all.length > 0 && !compact && (
            <span className="bg-ai/15 text-caption text-ai tabular rounded-full px-1.5 font-medium">
              {all.length}
            </span>
          )}
          {!compact && !mobile && (
            <span className="text-caption text-muted-foreground ml-auto flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Kbd>J</Kbd>
                <Kbd>K</Kbd> navegar
              </span>
              <span className="flex items-center gap-1">
                <Kbd>A</Kbd> aprobar
              </span>
              <span className="flex items-center gap-1">
                <Kbd>D</Kbd> descartar
              </span>
            </span>
          )}
          <SyncMailButton className={cn((mobile || compact) && 'ml-auto')} />
        </div>
        {(mobile || compact) && (
          <p className="text-small text-muted-foreground">
            {mobile ? 'Desliza → para aprobar, ← para descartar' : `${accounts.length} cuentas conectadas`}
          </p>
        )}
      </header>

      <div className={cn('min-h-0 flex-1 overflow-y-auto pb-24', compact ? 'px-3' : 'px-4 pt-4')}>
        <div className={cn(!compact && 'mx-auto max-w-2xl')}>
          <div className="mb-3 flex gap-1.5" role="tablist" aria-label="Filtrar por cuenta">
            {(['all', 'gmail', 'outlook'] as const).map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  'text-caption rounded-full border px-2.5 transition-colors duration-120',
                  mobile ? 'h-9' : 'h-7',
                  filter === f
                    ? 'border-primary/60 bg-primary/12 text-foreground'
                    : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                {{ all: 'Todas', gmail: 'Gmail', outlook: 'Outlook' }[f]}
                <span className="tabular ml-1 opacity-70">
                  {f === 'all' ? all.length : all.filter((x) => providerOf(x.email?.account_id) === f).length}
                </span>
              </button>
            ))}
          </div>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-40 rounded-xl" />
              ))}
            </div>
          ) : (
            <AnimatePresence initial={false} mode="popLayout">
              {pending.map((s) => (
                <SuggestionCard
                  key={s.id}
                  decision={decisions[s.id]}
                  s={s}
                  project={s.suggested_project_id ? projects.get(s.suggested_project_id) : undefined}
                  selected={!mobile && s.id === selected?.id}
                  mobile={mobile}
                  compact={compact}
                  onSelect={() => setSelectedId(s.id)}
                  onApprove={() => decide(s.id, 'approve')}
                  onApproveBacklog={() => decide(s.id, 'approve', 'backlog')}
                  onSchedule={() => decide(s.id, 'approve', 'calendar')}
                  provider={providerOf(s.email?.account_id)}
                  onDismiss={() => decide(s.id, 'dismiss')}
                />
              ))}
            </AnimatePresence>
          )}

          {!isLoading && pending.length === 0 && (
            <EmptyState
              icon={Inbox}
              title="Bandeja al día"
              description="Cuando la IA detecte tareas en tus correos aparecerán aquí."
            />
          )}

          {!compact && (
            <button
              type="button"
              onClick={() => setView('settings')}
              className="border-border text-small text-muted-foreground hover:border-border-strong hover:text-foreground mt-4 flex w-full items-center gap-3 rounded-xl border border-dashed p-3 text-left"
            >
              <Zap className="text-ai size-4" />
              <span className="flex-1">
                {activeRules} {activeRules === 1 ? 'regla' : 'reglas'} de auto-aprobación activas ·{' '}
                {accounts.length} cuentas conectadas
              </span>
              <Sparkles className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
