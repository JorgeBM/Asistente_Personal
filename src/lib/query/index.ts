import { QueryClient, useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { toast } from 'sonner'

export const queryClient = new QueryClient({
  defaultOptions: {
    // gcTime ≥ maxAge de la caché persistida (7 días) para poder restaurarla sin conexión
    queries: { staleTime: 60_000, gcTime: 7 * 24 * 60 * 60 * 1000, refetchOnWindowFocus: false, retry: 1 },
    mutations: { retry: 0 },
  },
})

/** Claves de caché centralizadas. */
export const qk = {
  profile: ['profile'] as const,
  projects: ['projects'] as const,
  tasks: ['tasks'] as const,
  blocks: ['blocks'] as const,
  goals: ['goals'] as const,
  milestones: ['milestones'] as const,
  suggestions: ['suggestions'] as const,
  accounts: ['accounts'] as const,
  calendarSources: ['calendar-sources'] as const,
  rules: ['rules'] as const,
}

type Row = { id: string; updated_at?: string }

const ts = (v?: string) => (v ? Date.parse(v) : NaN)

/**
 * Inserta o reemplaza una fila por id aplicando last-write-wins (CLAUDE.md §4.1):
 * se ignora la fila entrante si es más antigua que la versión del servidor en caché.
 */
export function upsertRow<T extends Row>(list: T[] | undefined, row: T): T[] {
  const current = list ?? []
  const i = current.findIndex((r) => r.id === row.id)
  if (i === -1) return [...current, row]
  const prev = current[i]
  if (ts(row.updated_at) < ts(prev.updated_at)) return current
  const next = current.slice()
  next[i] = row
  return next
}

interface OptimisticOptions<TVars, TResult, TCache> {
  queryKey: QueryKey
  mutationFn: (vars: TVars) => Promise<TResult>
  /** Cambio local inmediato sobre la caché */
  apply: (cache: TCache | undefined, vars: TVars) => TCache
  /** Integra la respuesta del servidor (por defecto no hace nada: llega por Realtime) */
  reconcile?: (cache: TCache | undefined, result: TResult, vars: TVars) => TCache
  /** Otras cachés afectadas que hay que restaurar si falla */
  alsoSnapshot?: QueryKey[]
  errorMessage?: string
  /** Ejecuta la escritura aunque no haya red (la capa api la encola; ver lib/supabase/outbox). */
  offlineQueue?: boolean
}

/**
 * Mutación optimista estándar: la UI cambia antes de la respuesta y,
 * si falla, se restaura el estado anterior y se avisa con un toast.
 */
export function useOptimisticMutation<TVars, TResult, TCache>(
  opts: OptimisticOptions<TVars, TResult, TCache>,
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: opts.mutationFn,
    networkMode: opts.offlineQueue ? 'always' : 'online',
    onMutate: async (vars: TVars) => {
      const keys = [opts.queryKey, ...(opts.alsoSnapshot ?? [])]
      await Promise.all(keys.map((k) => qc.cancelQueries({ queryKey: k })))
      const snapshots = keys.map((k) => [k, qc.getQueryData(k)] as const)
      qc.setQueryData<TCache>(opts.queryKey, (c) => opts.apply(c, vars))
      return { snapshots }
    },
    onError: (err, _vars, ctx) => {
      ctx?.snapshots.forEach(([k, data]) => qc.setQueryData(k, data))
      toast.error(opts.errorMessage ?? 'No se pudo guardar el cambio', {
        description: (err as Error).message,
      })
    },
    onSuccess: (result, vars) => {
      if (opts.reconcile) qc.setQueryData<TCache>(opts.queryKey, (c) => opts.reconcile!(c, result, vars))
    },
  })
}
