import { useMemo } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { queryClient } from '@/lib/query'
import { CACHE_BUSTER, CACHE_MAX_AGE, createPersister } from '@/lib/query/persist'
import { backend } from '@/lib/supabase/client'
import { useSession } from '@/lib/supabase/session'

/**
 * Con Supabase y sesión iniciada, la caché se persiste por usuario (arranque instantáneo y
 * lectura sin conexión). En modo demo no: los datos simulados viven solo en memoria.
 */
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const userId = useSession((s) => s.session?.user.id)
  const persister = useMemo(() => (userId ? createPersister(userId) : null), [userId])

  if (backend === 'mock' || !persister) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: CACHE_MAX_AGE,
        buster: CACHE_BUSTER,
        dehydrateOptions: { shouldDehydrateMutation: () => false },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  )
}
