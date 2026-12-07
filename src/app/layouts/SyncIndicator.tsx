import { useSyncExternalStore } from 'react'
import { onlineManager, useIsMutating } from '@tanstack/react-query'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useOutbox } from '@/lib/supabase/outbox'
import { useSyncStatus } from '@/lib/query/sync'
import { cn } from '@/lib/utils'

const useOnline = () =>
  useSyncExternalStore(
    (cb) => onlineManager.subscribe(cb),
    () => onlineManager.isOnline(),
  )

/**
 * ● sincronizado · ◐ pendiente · ○ sin conexión (CLAUDE.md §5.6).
 * Sin conexión, los cambios se aplican en local y quedan en cola: TanStack Query
 * pausa las mutaciones y las reanuda al volver la red.
 */
export function SyncIndicator({ collapsed }: { collapsed?: boolean }) {
  const online = useOnline()
  const queued = useOutbox((s) => s.pending)
  const mutating = useIsMutating() + queued
  const realtime = useSyncStatus((s) => s.realtime)
  const state = !online ? 'offline' : mutating || realtime !== 'live' ? 'pending' : 'synced'
  const label = !online
    ? mutating
      ? `Sin conexión · ${mutating} ${mutating === 1 ? 'cambio' : 'cambios'} en cola`
      : 'Sin conexión'
    : mutating
      ? 'Sincronizando…'
      : realtime !== 'live'
        ? 'Reconectando…'
        : 'Sincronizado'
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="status"
          aria-live="polite"
          className={cn(
            'text-caption text-muted-foreground flex h-7 min-w-0 items-center gap-1.5 px-1.5',
            !collapsed && 'flex-1',
          )}
        >
          <span
            className={cn(
              'size-2 shrink-0 rounded-full transition-colors duration-200',
              state === 'synced' && 'bg-success',
              state === 'pending' && 'bg-warning animate-pulse',
              state === 'offline' && 'border-muted-foreground border',
            )}
          />
          {!collapsed && <span className="truncate">{label}</span>}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}
