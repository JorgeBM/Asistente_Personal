import { create } from 'zustand'
import type { ChannelStatus } from '@/lib/supabase/realtime'

/** Estado del canal Realtime para el indicador de sincronización (● ◐ ○). */
export const useSyncStatus = create<{ realtime: ChannelStatus; setRealtime: (s: ChannelStatus) => void }>(
  (set) => ({ realtime: 'live', setRealtime: (realtime) => set({ realtime }) }),
)
