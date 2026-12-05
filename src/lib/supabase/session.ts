import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'

interface SessionState {
  /** false hasta que se resuelve la sesión inicial (evita parpadeo de la pantalla de acceso) */
  ready: boolean
  session: Session | null
  set: (session: Session | null) => void
}

/** Sesión de Supabase Auth. La rellena `AuthProvider` (app/providers). */
export const useSession = create<SessionState>((set) => ({
  ready: false,
  session: null,
  set: (session) => set({ session, ready: true }),
}))

export const currentUserId = () => useSession.getState().session?.user.id ?? null
