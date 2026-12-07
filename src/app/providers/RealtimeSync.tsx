import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSyncStatus } from '@/lib/query/sync'
import { backend } from '@/lib/supabase/client'
import { subscribeRowChanges } from '@/lib/supabase/realtime'
import { startOutbox } from '@/lib/supabase/outbox'
import { useSession } from '@/lib/supabase/session'
import { scheduleIncomingSuggestionDemo, subscribe as subscribeMock } from '@/mocks/db'
import { applyChange } from './apply-change'

/** Mantiene la caché al día con los cambios de otros dispositivos (o del mock en modo demo). */
export function RealtimeSync() {
  const qc = useQueryClient()
  const userId = useSession((s) => s.session?.user.id)

  useEffect(() => {
    if (backend === 'mock') {
      scheduleIncomingSuggestionDemo() // demo: llega una sugerencia a los 20 s
      return subscribeMock((e) =>
        applyChange(qc, { table: e.table, eventType: e.eventType, new: { ...e.new }, old: {} }),
      )
    }
    if (!userId) return
    const stopOutbox = startOutbox(userId)
    let wasLive = false
    const setRealtime = useSyncStatus.getState().setRealtime
    const stopRealtime = subscribeRowChanges(
      userId,
      (c) => applyChange(qc, c),
      (status) => {
        setRealtime(status)
        // Tras una reconexión pudimos perder eventos: se revalidan las cachés activas
        if (status === 'live' && wasLive) void qc.invalidateQueries()
        if (status === 'live') wasLive = true
      },
    )
    return () => {
      stopRealtime()
      stopOutbox()
    }
  }, [qc, userId])

  return null
}
