import { sb } from './client'

/** Tablas publicadas en `supabase_realtime` (ver migración inicial §12). */
export const SYNCED_TABLES = [
  'tasks',
  'time_blocks',
  'ai_suggestions',
  'monthly_goals',
  'milestones',
  'projects',
  'calendar_sources',
  'auto_approve_rules',
  'email_accounts',
  'profiles',
] as const
export type SyncedTable = (typeof SYNCED_TABLES)[number]

export interface RowChange {
  table: SyncedTable
  eventType: 'INSERT' | 'UPDATE' | 'DELETE'
  new: { id?: string; [k: string]: unknown }
  old: { id?: string }
}

export type ChannelStatus = 'connecting' | 'live' | 'down'

/**
 * Un canal por usuario con `postgres_changes` filtrado por propietario (la RLS se aplica
 * igualmente en el servidor). Devuelve la función para cancelar la suscripción.
 */
export function subscribeRowChanges(
  userId: string,
  onChange: (c: RowChange) => void,
  onStatus: (s: ChannelStatus) => void,
): () => void {
  const channel = sb().channel(`sync:${userId}`)
  for (const table of SYNCED_TABLES) {
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table,
        filter: table === 'profiles' ? `id=eq.${userId}` : `user_id=eq.${userId}`,
      },
      (p) =>
        onChange({
          table,
          eventType: p.eventType,
          new: p.new as RowChange['new'],
          old: p.old as RowChange['old'],
        }),
    )
  }
  onStatus('connecting')
  channel.subscribe((status) =>
    onStatus(
      status === 'SUBSCRIBED'
        ? 'live'
        : status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT'
          ? 'down'
          : 'connecting',
    ),
  )
  return () => void sb().removeChannel(channel)
}
