import { useEffect } from 'react'
import { queryClient } from '@/lib/query'
import { clearPersistedCache } from '@/lib/query/persist'
import { backend, supabase } from '@/lib/supabase/client'
import { useSession } from '@/lib/supabase/session'

/** Escucha Supabase Auth y publica la sesión en `useSession`. Al cerrar sesión limpia las cachés. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const set = useSession.getState().set
    if (backend === 'mock' || !supabase) return set(null)
    void supabase.auth.getSession().then(({ data }) => set(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const prev = useSession.getState().session
      if (event === 'SIGNED_OUT' && prev) {
        queryClient.clear()
        clearPersistedCache(prev.user.id)
      }
      set(session)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return <>{children}</>
}
